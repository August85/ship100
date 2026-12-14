import XCTest

final class FindUITests: XCTestCase {
    func testPlayAFullRound() {
        let app = XCUIApplication()
        app.launchArguments = ["-silent", "-seed", "11"]
        app.launch()

        // Explore screen: every animal is a tile; tapping one doesn't break anything.
        XCTAssertTrue(app.descendants(matching: .any)["animal-cow"].waitForExistence(timeout: 5))
        app.descendants(matching: .any)["animal-cow"].tap()

        app.buttons["play"].tap()
        let target = app.buttons["target"]
        XCTAssertTrue(target.waitForExistence(timeout: 5))

        for _ in 0..<5 {
            let id = target.value as? String ?? ""
            XCTAssertFalse(id.isEmpty)
            let tile = app.descendants(matching: .any)["animal-\(id)"]
            XCTAssertTrue(tile.waitForExistence(timeout: 5))
            tile.tap()
            let moved = NSPredicate(format: "value != %@", id)
            expectation(for: moved, evaluatedWith: target)
            waitForExpectations(timeout: 5)
        }
        XCTAssertTrue(app.descendants(matching: .any)["celebrate"].waitForExistence(timeout: 5))
        app.buttons["again"].tap()
        XCTAssertFalse((target.value as? String ?? "").isEmpty, "a new round starts")
        app.buttons["home"].tap()
        XCTAssertTrue(app.buttons["play"].waitForExistence(timeout: 5))
    }
}
