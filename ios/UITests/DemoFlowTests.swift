import XCTest

/// Plays the main flow at a human pace for the demo video (see `ios/media/record_demo.sh`).
/// It is not a correctness test: it waits on screens and pauses so a viewer can follow.
///
/// Set `DEMO_SHOTS_DIR` (pass it as `TEST_RUNNER_DEMO_SHOTS_DIR` to xcodebuild) to save screenshots there.
@MainActor
final class DemoFlowTests: XCTestCase {
    private let app = XCUIApplication()

    func testDemoFlow() throws {
        continueAfterFailure = false
        app.launchArguments = ["-uiTestReset"]  // start in Arabic, like a fresh install
        app.launch()
        mark("start")
        pause(1)
        shot("1_upload")

        try choosePhotoFromLibrary()
        mark("t1_picked")
        app.swipeUp(velocity: .fast)
        let next = app.buttons["processing.next"]
        tap(app.buttons["upload.explain"], until: next, timeout: 30)

        // Processing: the photo-quality check (sharpness, brightness) and the lines Vision read.
        mark("t2_processing")
        pause(1.5)
        shot("2_processing")
        app.swipeUp(velocity: .fast)
        pause(0.5)
        tap(next, until: app.buttons["speak"], timeout: 10)

        // Results: summary, then find a group with a "check this" value.
        mark("t3_results")
        pause(1.5)
        shot("3_results")
        let flagged = try openGroupWithFlaggedValue()
        mark("t4_flagged")
        scrollIntoView(flagged.source.exists ? flagged.source : flagged.check)
        pause(2)
        shot("4_check_this")

        // One explanation: where on the paper the number was read.
        if flagged.source.exists && flagged.source.isHittable {
            flagged.source.tap()
            pause(2)
            shot("5_source")
        }

        mark("t5_source")
        // Arabic -> English -> Arabic.
        app.buttons["languageToggle"].tap()
        pause(2.5)
        shot("6_english")
        app.buttons["languageToggle"].tap()
        pause(0.5)

        // The spoken Egyptian Arabic summary.
        mark("t6_language")
        let speak = app.buttons["speak"]
        for _ in 0..<4 where !speak.isHittable { app.swipeDown(velocity: .fast) }
        mark("t7_speak")
        speak.tap()
        pause(8)
        mark("end")
    }

    /// Writes the wall-clock time of a moment in the flow, so the recording can be trimmed to it.
    private func mark(_ name: String) {
        guard let folder = ProcessInfo.processInfo.environment["DEMO_SHOTS_DIR"] else { return }
        let url = URL(fileURLWithPath: folder).appendingPathComponent("\(name).time")
        try? String(Date().timeIntervalSince1970).write(to: url, atomically: true, encoding: .utf8)
    }

    /// Opens the Photos picker and picks the photo `xcrun simctl addmedia` added. A fresh simulator also has
    /// Apple's older sample photos; Photos labels this year's photos without a year ("Photo, 09 December, ...").
    private func choosePhotoFromLibrary() throws {
        app.buttons["upload.library"].tap()
        // The picker runs in its own process on recent iOS; look in the app first, then in that process.
        let picker = XCUIApplication(bundleIdentifier: "com.apple.PhotosUIService")
        pause(2)
        let host = app.scrollViews.images.firstMatch.waitForExistence(timeout: 3) ? app : picker
        let thisYear = NSPredicate(format: "label BEGINSWITH 'Photo' AND NOT (label MATCHES '.*(19|20)[0-9]{2},.*')")
        let photo = host.scrollViews.images.matching(thisYear).firstMatch
        for _ in 0..<4 where !(photo.exists && photo.isHittable) {
            host.scrollViews.firstMatch.swipeUp()
        }
        XCTAssertTrue(photo.waitForExistence(timeout: 5), "The added photo isn't in the picker. Run xcrun simctl addmedia first.")
        photo.tap()
        // The photo loads in the background; Explain turns on once it's ready.
        let ready = expectation(for: NSPredicate(format: "isEnabled == true"), evaluatedWith: app.buttons["upload.explain"])
        wait(for: [ready], timeout: 15)
    }

    /// Taps each test group until one shows a "check this" warning.
    private func openGroupWithFlaggedValue() throws -> (check: XCUIElement, source: XCUIElement) {
        let tabs = app.buttons.matching(NSPredicate(format: "identifier BEGINSWITH 'tab.'"))
        for index in 0..<tabs.count {
            let check = app.descendants(matching: .any).matching(NSPredicate(format: "identifier BEGINSWITH 'check.'")).firstMatch
            if check.exists {
                let marker = check.identifier.dropFirst("check.".count)
                return (check, app.buttons["source.\(marker)"])
            }
            tabs.element(boundBy: index).tap()
            pause(1.5)
        }
        let check = app.descendants(matching: .any).matching(NSPredicate(format: "identifier BEGINSWITH 'check.'")).firstMatch
        XCTAssertTrue(check.exists, "No value was flagged 'check this' in this report.")
        return (check, app.buttons["source.\(check.identifier.dropFirst("check.".count))"])
    }

    /// Taps, and taps once more if the next screen doesn't come (a tap during a scroll is ignored).
    private func tap(_ button: XCUIElement, until next: XCUIElement, timeout: TimeInterval) {
        button.tap()
        if !next.waitForExistence(timeout: 3), button.exists { button.tap() }
        XCTAssertTrue(next.waitForExistence(timeout: timeout))
    }

    /// Scrolls down in short, readable steps until the element is on screen.
    private func scrollIntoView(_ element: XCUIElement) {
        let bottom = app.frame.maxY * 0.8
        for _ in 0..<4 {
            if element.exists, element.frame.maxY > 0, element.frame.maxY < bottom { return }
            let from = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.75))
            from.press(forDuration: 0.05, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.45)),
                       withVelocity: .slow, thenHoldForDuration: 0.1)
        }
    }

    private func pause(_ seconds: TimeInterval) {
        Thread.sleep(forTimeInterval: seconds)
    }

    private func shot(_ name: String) {
        guard let folder = ProcessInfo.processInfo.environment["DEMO_SHOTS_DIR"] else { return }
        let data = XCUIScreen.main.screenshot().pngRepresentation
        try? data.write(to: URL(fileURLWithPath: folder).appendingPathComponent("\(name).png"))
    }
}
