"""Run after npm run build using Python Playwright and Chromium."""
import json
import os
import re
import unittest
from pathlib import Path

from playwright.sync_api import sync_playwright


class ReportTest(unittest.TestCase):
    def test_one_report_per_completed_interview(self):
        self.run_report(False)

    def test_quota_allows_download_and_manual_retry(self):
        self.run_report(True)

    def run_report(self, limited):
        dist = Path(__file__).resolve().parents[1] / "dist"
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
            page = browser.new_page()
            page.set_default_timeout(8000)
            reports = []

            def serve(route):
                path = route.request.url.removeprefix("https://app.test/").split("?")[0]
                if path == "api/interview":
                    if page.url.endswith("/report"):
                        reports.append(route)
                        return
                    return route.fulfill(json={"text": json.dumps({"score": 8})})
                file = dist / path
                route.fulfill(path=file if file.is_file() else dist / "index.html")

            page.route("**/*", serve)
            page.goto("https://app.test/setup")
            page.locator("input[type=text]").first.fill("Tester")
            page.locator("select").nth(0).select_option(label="Software Engineer")
            page.locator("select").nth(1).select_option(label="Fresher")
            page.get_by_role("button", name="Review Resume & Continue").click()
            page.get_by_role("button", name="Start Interview Anyway").click()
            for _ in range(5):
                page.wait_for_url("**/interview")
                # Input must survive the route animation even when the question arrives immediately.
                page.locator("textarea:enabled").fill("Sample answer")
                page.wait_for_timeout(550)
                self.assertEqual(page.locator("textarea").input_value(), "Sample answer")
                page.get_by_role("button", name="Submit Answer").click()
                page.get_by_role("button", name=re.compile("Next Question|View Final Report")).click()
            page.wait_for_url("**/report")
            # Keep the response pending through the animated page transition.
            page.wait_for_timeout(900)
            if limited:
                self.assertEqual(len(reports), 1)
                reports.pop().fulfill(status=429, json={"error": "Gemini usage limit reached. Wait at least a minute before retrying."})
                alert = page.get_by_role("alert").inner_text()
                self.assertIn("at least a minute", alert)
                with page.expect_download() as transcript:
                    page.get_by_role("button", name="Save answers").click()
                self.assertEqual(transcript.value.path().read_text().count("Sample answer"), 5)
                self.assertEqual(len(reports), 0)
                page.get_by_role("button", name="Retry report").click()
                page.wait_for_timeout(900)
            for route in reports:
                route.fulfill(json={"text": json.dumps({"overall": 8, "technical": 7, "communication": 9})})
            page.get_by_text("Performance Report", exact=True).wait_for()
            page.wait_for_load_state("networkidle")
            count = page.evaluate("JSON.parse(localStorage.getItem('ai-interview-dashboard')).completedInterviews")
            self.assertEqual((len(reports), count), (1, 1))
            with page.expect_download() as export:
                page.get_by_role("button", name="Save report").click()
            self.assertIn("Overall 8/10", export.value.path().read_text())
            browser.close()


if __name__ == "__main__":
    unittest.main()
