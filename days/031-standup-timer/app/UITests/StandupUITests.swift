import XCTest

final class StandupUITests: XCTestCase {
    /// Add three people, run the whole standup with Next, park a topic on the way, and land on the recap.
    func testFullStandup() {
        let app = XCUIApplication()
        app.launchArguments = ["-reset"]
        app.launch()

        let field = app.textFields["addName"]
        XCTAssertTrue(field.waitForExistence(timeout: 5))
        field.tap()
        field.typeText("Ana\n")
        field.typeText("Bo\n")
        field.typeText("Cy\n")

        let start = app.buttons["start"]
        XCTAssertTrue(start.label.contains("3 people"))
        start.tap()

        let next = app.buttons["next"]
        XCTAssertTrue(next.waitForExistence(timeout: 5))
        XCTAssertTrue(app.staticTexts["1 of 3"].exists)

        app.buttons["park"].tap()
        let parkText = app.textFields["parkText"]
        XCTAssertTrue(parkText.waitForExistence(timeout: 5))
        parkText.tap()
        parkText.typeText("Who owns the flaky test")
        app.buttons["parkSave"].tap()

        XCTAssertTrue(next.waitForExistence(timeout: 5))
        next.tap()
        XCTAssertTrue(app.staticTexts["2 of 3"].waitForExistence(timeout: 2))
        next.tap()
        XCTAssertEqual(next.label, "Finish")
        next.tap()

        XCTAssertTrue(app.navigationBars["Standup done"].waitForExistence(timeout: 5))
        XCTAssertTrue(app.staticTexts["Who owns the flaky test"].exists)
        app.buttons["done"].tap()
        XCTAssertTrue(app.buttons["start"].waitForExistence(timeout: 5))
    }
}
