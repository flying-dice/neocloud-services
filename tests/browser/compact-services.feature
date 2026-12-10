Feature: Use Services in a narrow window
  Story: ../../requirements/stories/014-use-in-a-narrow-window.md
  Scenario: Navigate the compact layout by touch from a slashless mount
    Given I open the compact app without the trailing slash in light or dark mode
    When I tap through filters, the list and a service
    Then I can read its detail and return to the list and filters
