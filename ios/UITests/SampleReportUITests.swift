import XCTest

/// End to end: load the bundled sample report, read it on device, and reach the results screen.
@MainActor
final class SampleReportUITests: XCTestCase {
    func testSampleReportReachesResults() {
        let app = XCUIApplication()
        // The app clears its saved settings when it sees this flag, so every run starts in Arabic.
        app.launchArguments = ["-uiTestReset"]
        app.launch()

        app.buttons["upload.sample"].tap()
        let explain = app.buttons["upload.explain"]
        XCTAssertTrue(explain.isEnabled)
        explain.tap()

        let next = app.buttons["processing.next"]
        XCTAssertTrue(next.waitForExistence(timeout: 30))
        next.tap()
        XCTAssertTrue(app.buttons["speak"].waitForExistence(timeout: 5))
    }
}
