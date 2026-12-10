Feature: Know why services do not load
  Story: ../../requirements/stories/012-recover-when-nothing-loads.md
  Scenario: Distinguish no service manager from a healthy empty list
    Given a configured provider has no service manager
    When I unlock Services
    Then I see why the service manager is unavailable
    When a service manager with no approved services answers and I retry
    Then I see the healthy empty state
  Scenario: Clear scoped data when access is denied
    Given I can open Services with a valid application access code
    Then a wrong code does not show service data
    When I open a service with the valid code and the server later denies access
    Then the access form returns and the list and selected service are cleared
  Scenario: Unlock after the Services interface is ready
    Given the browser is still loading the Services module
    Then the access code and Unlock controls are disabled
    And pressing Enter does not submit or navigate
    When the Services module finishes loading
    Then I can unlock and see the approved services
    And the access code does not appear in the address or history
