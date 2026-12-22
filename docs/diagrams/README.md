# Diagrams as code

Each diagram is a Mermaid text file in `src/` (rendered PNGs in `png/`). GitHub renders the blocks below directly. Regenerate PNGs with `mmdc -i src/NAME.mmd -o png/NAME.png`.

## 1. Use case diagram

```mermaid
flowchart LR
  Operator(["👤 Operator"])
  QA(["👤 QA Analyst"])
  Visitor(["👤 Visitor"])
  subgraph SYS["Aerolattice Fleet Simulator + Web Portal"]
    UC1([Run Simulation])
    UC2([Validate Input Files])
    UC3([Degrade Communications])
    UC4([Export Telemetry])
    UC5([View Telemetry Dashboard])
    UC6([Browse Product Pages])
    UC7([Send Contact Message])
    UC8([Validate Contact Input])
  end
  Operator --- UC1
  Operator --- UC4
  QA --- UC5
  QA --- UC4
  Visitor --- UC6
  Visitor --- UC7
  Visitor --- UC5
  UC1 -. "«include»" .-> UC2
  UC7 -. "«include»" .-> UC8
  UC3 -. "«extend»" .-> UC1
  UC4 -. "«extend»" .-> UC1
```

## 2. Package diagram

```mermaid
flowchart TB
  subgraph DESK["«package» desktop-sim (Java)"]
    direction TB
    subgraph GUI["«package» Container.gui"]
      G1["MainWindow · SimulationPanel · SimulationWindow"]
    end
    subgraph CTRL["«package» Container.controller"]
      C1["Controller (duplicate, see tech debt)"]
    end
    subgraph MODEL["«package» Container.model"]
      M1["Simulator · Drone · Environment · FormationManager<br/>CollisionAvoidance · CommunicationModule · Logger<br/>Vector3D · Matrix3x3 · InputValidator · BoundaryPolicy"]
    end
    GUI -. "«import»" .-> MODEL
  end
  subgraph WEB["«package» web (Node.js)"]
    direction TB
    subgraph FE["«package» frontend"]
      F1["client site · workspace · CSS · JS"]
    end
    subgraph BE["«package» backend"]
      B1["routes/app · controllers · services · repositories"]
    end
    FE -. "«access» HTTP/JSON" .-> BE
  end
  subgraph FILES["«package» data files"]
    D1["metrics.txt · positions.csv · team.json"]
  end
  MODEL -. "«create» writes" .-> FILES
  BE -. "«access» reads" .-> FILES
```

## 3. Class diagram

```mermaid
classDiagram
  direction LR
  class Simulator {
    -double currentTime
    -double dt
    -double totalSimulationTime
    -int numberOfDrones
    -int userDroneIndex
    +Simulator(String configFile)
    +run() void
    +getFleet() List~Drone~
    +getCommunicationMatrix() boolean[][]
    +getEnvironment() Environment
    +setUserDroneTarget(Vector3D) void
  }
  class Thread
  class Drone {
    -double mass
    -Vector3D position
    -Vector3D velocity
    -Vector3D angles
    -Vector3D angularVelocity
    +update(Vector3D thrustBody, Vector3D torqueBody, double dt) void
    +getRotationMatrix() Matrix3x3
    +addNeighbor(Vector3D, Vector3D) void
    +clearNeighbors() void
  }
  class NeighborDataInner["Drone.NeighborData"] {
    +Vector3D position
    +Vector3D velocity
  }
  class Controller {
    -double kpPos
    -double kdPos
    -double kpOrient
    -double kdOrient
    -double mass
    +computeControl(...) ControlOutput
  }
  class ControlOutput {
    +Vector3D thrust
    +Vector3D torque
  }
  class FormationManager {
    -double kPos
    -double kVel
    +computeFormationForces(List~Drone~, double range) Vector3D[]
  }
  class CollisionAvoidance {
    -double kRep
    -double safeDistance
    +computeRepulsiveForces(List~Drone~) Vector3D[]
  }
  class CommunicationModule {
    -double communicationRange
    -double packetLossProbability
    -boolean[][] connectivity
    +updateCommunication(List~Drone~, Logger) void
    +getCommunicationMatrix() boolean[][]
  }
  class Environment {
    -double width
    -double height
    -double depth
    -BoundaryPolicy policy
    +enforceBounds(Drone) void
    +setBoundaryPolicy(BoundaryPolicy) void
  }
  class BoundaryPolicy {
    <<interface>>
    +apply(Drone, Environment) void
  }
  class ReflectPolicy
  class RespawnPolicy
  class Logger {
    -int totalMessages
    -int successfulMessages
    +logStep(double, List~Drone~, List~Vector3D~) void
    +computeMetrics(List~Drone~) void
    +savePositions() void
    +registerMessage(boolean) void
  }
  class InputValidator {
    <<utility>>
    +validateConfig(String) List~String~
    +validatePositions(String, double, double, double) List~String~
  }
  class Vector3D {
    +double x
    +double y
    +double z
    +add(Vector3D) Vector3D
    +subtract(Vector3D) Vector3D
    +scale(double) Vector3D
    +dotProduct(Vector3D) double
    +crossProduct(Vector3D) Vector3D
    +magnitude() double
    +normalize() Vector3D
  }
  class Matrix3x3 {
    +double[][] data
    +multiply(Matrix3x3) Matrix3x3
    +multiply(Vector3D) Vector3D
    +transpose() Matrix3x3
    +identity()$ Matrix3x3
  }
  class MainWindow
  class SimulationPanel
  Thread <|-- Simulator
  Simulator "1" *-- "1..*" Drone : fleet
  Simulator "1" *-- "1" CommunicationModule
  Simulator "1" *-- "1" FormationManager
  Simulator "1" *-- "1" CollisionAvoidance
  Simulator "1" *-- "1" Controller
  Simulator "1" *-- "1" Environment
  Simulator "1" *-- "1" Logger
  Simulator ..> InputValidator : uses
  Controller ..> ControlOutput : returns (nested class)
  Drone "1" o-- "*" NeighborDataInner
  Drone --> Vector3D
  Drone --> Matrix3x3
  Environment --> BoundaryPolicy
  BoundaryPolicy <|.. ReflectPolicy
  BoundaryPolicy <|.. RespawnPolicy
  CommunicationModule ..> Logger : registerMessage
  MainWindow --> Simulator
  MainWindow *-- SimulationPanel
  SimulationPanel --> Simulator : reads fleet
```

## 4. Object diagram (snapshot at t = 0)

```mermaid
classDiagram
  direction LR
  class sim["sim : Simulator"] {
    currentTime = 0.000
    dt = 0.005
    numberOfDrones = 5
  }
  class d0["drone0 : Drone"] {
    position = (5.0, 5.0, 5.0)
    velocity = (0, 0, 0)
  }
  class d1["drone1 : Drone"] {
    position = (10.0, 5.0, 5.0)
    velocity = (0, 0, 0)
  }
  class d4["drone4 : Drone"] {
    position = (7.5, 7.5, 10.0)
    velocity = (0, 0, 0)
  }
  class comms["comms : CommunicationModule"] {
    communicationRange = 5.0
    packetLossProbability = 0.05
  }
  class env["env : Environment"] {
    width = 50.0
    height = 50.0
    depth = 50.0
  }
  class log["logger : Logger"] {
    totalMessages = 0
    successfulMessages = 0
  }
  sim --> d0 : fleet[0]
  sim --> d1 : fleet[1]
  sim --> d4 : fleet[4]
  sim --> comms
  sim --> env
  sim --> log
```

## 5. Component diagram (Implementation view)

```mermaid
flowchart LR
  subgraph DESKTOP["desktop-sim (Java application)"]
    GUIc[["«component» GUI<br/>MainWindow, SimulationPanel"]]
    SIMc[["«component» Simulation Core<br/>Simulator, Drone, Controller"]]
    SWc[["«component» Swarm Behaviour<br/>FormationManager, CollisionAvoidance"]]
    COMc[["«component» Communication<br/>CommunicationModule"]]
    VALc[["«component» Input Validation<br/>InputValidator"]]
    TELc[["«component» Telemetry<br/>Logger"]]
    MATHc[["«component» Math<br/>Vector3D, Matrix3x3"]]
    GUIc -->|"getFleet()"| SIMc
    SIMc --> SWc
    SIMc --> COMc
    SIMc --> VALc
    SIMc --> TELc
    SIMc --> MATHc
    SWc --> MATHc
  end
  CSV[("positions.csv<br/>metrics.txt")]
  TELc -- "writes" --> CSV
  subgraph WEBAPP["web (Node.js)"]
    API[["«component» REST API<br/>routes → controllers → services"]]
    REPO[["«component» File Repository"]]
    UI[["«component» Web Frontend<br/>HTML/CSS/JS"]]
    UI -->|"HTTP JSON"| API
    API --> REPO
  end
  REPO -- "reads" --> CSV
```

## 6. Deployment diagram

```mermaid
flowchart TB
  subgraph DEV["Operator workstation (Windows/Linux, JRE 17+)"]
    JAR["«artifact» desktop-sim classes<br/>Container.Main"]
    FILES[("«artifact» drone_input.txt<br/>drone_initial_positions.txt<br/>positions.csv, metrics.txt")]
    JAR --- FILES
  end
  subgraph HOST["Web host / PaaS (Node 20+ runtime)"]
    NODE["«execution environment» Node.js<br/>«artifact» backend + frontend"]
    DATA[("«artifact» data/<br/>metrics.txt, positions.csv, team.json")]
    NODE --- DATA
  end
  subgraph CLIENT["Visitor device"]
    BROWSER["«execution environment» Web browser"]
  end
  subgraph GH["GitHub (SaaS)"]
    REPO[("Repository + Actions CI")]
  end
  BROWSER -- "HTTPS :443" --> NODE
  FILES -. "copy of telemetry files" .-> DATA
  DEV -- "git push / PR" --> REPO
  REPO -- "CI result, release tag" --> HOST
```

## 7. Activity diagram with fork/join and swimlanes

```mermaid
flowchart TB
  subgraph LA["Operator"]
    A1([Start application]) --> A2[Launch MainWindow]
  end
  subgraph LB["Simulator"]
    B1[Read drone_input.txt] --> B2{{Validate inputs}}
    B2 -->|"errors"| B3[Throw IOException with readable message]
    B2 -->|"valid"| B4[Create fleet from drone_initial_positions.txt]
    B4 --> B5[Start run loop]
    B5 --> B6{"currentTime ≤ totalTime?"}
    B6 -->|"yes"| F1[/"fork"/]
    F1 --> B7[Update communication]
    F1 --> B8[Compute formation forces]
    F1 --> B9[Compute repulsion forces]
    B7 --> J1[/"join"/]
    B8 --> J1
    B9 --> J1
    J1 --> B10[For each drone: control → update → enforce bounds]
    B10 --> B11[Log step]
    B11 --> B6
    B6 -->|"no"| B12[Compute metrics]
  end
  subgraph LC["Logger / Files"]
    C1[Write metrics.txt]
    C2[Write positions.csv]
  end
  A2 --> B1
  B3 --> A3([Show error dialog])
  B12 --> C1 --> C2 --> C3([End])
```

## 8. State machine: Simulation lifecycle

```mermaid
stateDiagram-v2
  [*] --> Configured : new Simulator(configFile) [inputs valid]
  [*] --> Rejected : new Simulator(configFile) [inputs invalid]
  Rejected --> [*] : IOException shown to operator
  Configured --> Running : run()
  state Running {
    [*] --> Stepping
    Stepping --> Stepping : tick [currentTime ≤ totalTime]
  }
  Running --> Completed : currentTime > totalTime / computeMetrics(), savePositions()
  Completed --> [*]
  note right of Running
    Paused is NOT implemented in the baseline.
    It is planned in PB003 (Pause / Resume / Reset).
  end note
```

## 9. State machine: drone boundary handling

```mermaid
stateDiagram-v2
  [*] --> InsideBounds
  InsideBounds --> InsideBounds : drone.update() [position within width×height×depth]
  InsideBounds --> OutsideBounds : drone.update() [any coordinate < 0 or > limit]
  OutsideBounds --> Reflecting : enforceBounds() [policy = ReflectPolicy]
  OutsideBounds --> Respawning : enforceBounds() [policy = RespawnPolicy]
  Reflecting --> InsideBounds : velocity×(-0.1) on crossed axis, position clamped
  Respawning --> InsideBounds : position = centre, velocity = 0
```

## 10. Sequence diagram: load files and start

```mermaid
sequenceDiagram
  actor Op as Operator
  participant MW as MainWindow
  participant Sim as Simulator
  participant IV as InputValidator
  participant Ctl as Controller
  participant Env as Environment
  Op->>MW: launch application
  MW->>Sim: new Simulator("drone_input.txt")
  Sim->>IV: validateConfig(file)
  IV-->>Sim: List of errors
  alt errors found
    Sim-->>MW: throw IOException(message)
    MW-->>Op: error dialog (JOptionPane)
  else inputs valid
    Sim->>Ctl: new Controller(file)
    Sim->>Env: new Environment(w, h, d)
    Sim->>IV: validatePositions(file, bounds)
    IV-->>Sim: List of errors
    Sim-->>MW: simulator ready
    MW->>Sim: start thread → run()
    Note over Sim: baseline asks for the controlled drone<br/>on the console (Scanner) in the constructor
  end
```

## 11. Sequence diagram: one simulation tick

```mermaid
sequenceDiagram
  participant Sim as Simulator
  participant Com as CommunicationModule
  participant Log as Logger
  participant Frm as FormationManager
  participant Col as CollisionAvoidance
  participant Ctl as Controller
  participant Dr as Drone
  participant Env as Environment
  loop while currentTime ≤ totalTime
    Sim->>Com: updateCommunication(fleet, logger)
    loop each sender/receiver pair in range
      Com->>Log: registerMessage(success)
      opt success
        Com->>Dr: addNeighbor(position, velocity)
      end
    end
    par forces
      Sim->>Frm: computeFormationForces(fleet, 5.0)
    and
      Sim->>Col: computeRepulsiveForces(fleet)
    end
    loop each drone
      Sim->>Ctl: computeControl(state, target)
      Ctl-->>Sim: ControlOutput(thrust, torque)
      Sim->>Dr: update(totalForce, torque, dt)
      Sim->>Env: enforceBounds(drone)
    end
    Sim->>Log: logStep(time, fleet, thrusts)
    Note over Sim: Thread.sleep(10) per tick
  end
  Sim->>Log: computeMetrics(fleet)
  Sim->>Log: savePositions()
```

## 12. Communication diagram (tick)

```mermaid
flowchart LR
  Sim(("sim : Simulator"))
  Com(("comms : CommunicationModule"))
  Log(("logger : Logger"))
  Frm(("formation : FormationManager"))
  Col(("avoid : CollisionAvoidance"))
  Ctl(("ctrl : Controller"))
  Dr(("drone : Drone"))
  Env(("env : Environment"))
  Sim -- "1: updateCommunication(fleet, logger)" --> Com
  Com -- "1.1: registerMessage(success)" --> Log
  Com -- "1.2: addNeighbor(p, v)" --> Dr
  Sim -- "2: computeFormationForces()" --> Frm
  Sim -- "3: computeRepulsiveForces()" --> Col
  Sim -- "4: computeControl()" --> Ctl
  Sim -- "5: update(force, torque, dt)" --> Dr
  Sim -- "6: enforceBounds(drone)" --> Env
  Sim -- "7: logStep()" --> Log
```

## 13. Interaction overview diagram

```mermaid
flowchart TB
  S([●]) --> I1["ref: sd Load files and start simulation<br/>(diagram 10)"]
  I1 --> D1{inputs valid?}
  D1 -->|"no"| E1["ref: show error dialog"] --> X1([◉])
  D1 -->|"yes"| I2["ref: sd One simulation tick<br/>(diagram 11)"]
  I2 --> D2{time ≤ totalTime?}
  D2 -->|"yes"| I2
  D2 -->|"no"| I3["ref: Export telemetry<br/>computeMetrics + savePositions"]
  I3 --> I4["ref: Portal reads telemetry<br/>GET /api/metrics, /api/positions"]
  I4 --> X2([◉])
```

## 14. Git branching and baselines

```mermaid
gitGraph
  commit id: "baseline" tag: "v0.1.0"
  branch feat/PB009-web-portal
  checkout feat/PB009-web-portal
  commit id: "feat: backend API"
  commit id: "feat: frontend pages"
  checkout main
  branch feat/PB001-input-validation
  checkout feat/PB001-input-validation
  commit id: "feat: InputValidator"
  commit id: "test: validator tests"
  checkout main
  merge feat/PB001-input-validation id: "PR #1"
  branch refactor/PB002-unit-tests
  checkout refactor/PB002-unit-tests
  commit id: "test: Vector3D, Matrix3x3"
  commit id: "refactor: BoundaryPolicy strategy"
  checkout main
  merge refactor/PB002-unit-tests id: "PR #2"
  merge feat/PB009-web-portal id: "PR #3"
  branch docs/PB014-diagrams
  checkout docs/PB014-diagrams
  commit id: "docs: diagrams as code"
  checkout main
  merge docs/PB014-diagrams id: "PR #4"
  commit id: "release" tag: "v1.0.0"
```
