# ADR-001: MVC for the desktop simulator
**Status:** Accepted (inherited, retained)
**Context:** The simulator must run physics independently of rendering, and the GUI only needs to read fleet state. Week 10 lists MVC for "multiple ways to view or interact with data".
**Decision:** Keep `model` (Simulator, Drone, ...), `gui` (MainWindow, SimulationPanel) and `controller` packages. The panel polls `Simulator.getFleet()` on a Swing timer; the simulator runs on its own thread.
**Consequences:** + physics testable without Swing (JUnit tests need no GUI). - A duplicate `Controller` class exists in both `model` and `controller` packages; consolidating it is tracked as technical debt.
