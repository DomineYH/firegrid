Feature: Tutorial completion
  As a first-time player
  I want to understand aiming and firing
  So that I can clear wave 1

  Scenario: Complete 60s tutorial
    Given I open the game
    When I follow the on-screen prompts to aim and fire once
    Then I should see "Tutorial Completed" within 90 seconds
    And telemetry should include "tutorial_end"
