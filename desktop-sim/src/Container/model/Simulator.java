package Container.model;
import java.awt.Color;
import java.io.FileInputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Properties;
import java.util.Scanner; // added for user input

public class Simulator extends Thread{

    private double currentTime = 0.0;
    private double dt;
    private double totalSimulationTime;
    private int numberOfDrones;

    private List<Drone> fleet;
    private CommunicationModule comms;
    private FormationManager formationManager;
    private CollisionAvoidance collisionAvoidance;
    private Controller controller;
    private Environment environment;
    private Logger logger;

    // New: desired position input by user
    private Vector3D userDroneTarget;
    private int userDroneIndex = 0; // default first drone (0) can be changed

    public Simulator() throws IOException {
        this("drone_input.txt");
    }

    public Simulator(String configFile) throws IOException {
        System.out.println("Working directory: " + System.getProperty("user.dir"));

        // PB001: validate inputs first; readable message instead of an unhandled exception
        if (new java.io.File(configFile).exists()) {
            java.util.List<String> problems = InputValidator.validateConfig(configFile);
            if (!problems.isEmpty()) {
                throw new IOException("Invalid input file(s):\n - " + String.join("\n - ", problems));
            }
        }

        Properties props = new Properties();
        boolean fileLoaded = false;

        try (FileInputStream in = new FileInputStream(configFile)) {
            props.load(in);
            fileLoaded = true;
            System.out.println("Config file loaded successfully!");
        } catch (IOException e) {
            System.out.println("Config file not found, using default values.");
        }

        dt = fileLoaded ? Double.parseDouble(props.getProperty("dt", "0.005")) : 0.005;
        totalSimulationTime = fileLoaded ? Double.parseDouble(props.getProperty("totalTime", "10.0")) : 10.0;
        numberOfDrones = fileLoaded ? Integer.parseInt(props.getProperty("numberOfDrones", "5")) : 5;

        controller = new Controller(configFile);
        fleet = new ArrayList<>();

        comms = fileLoaded 
                ? new CommunicationModule(Double.parseDouble(props.getProperty("commRange", "5.0")),
                                          Double.parseDouble(props.getProperty("packetLoss", "0.05")))
                : new CommunicationModule(5.0, 0.05);

        formationManager = new FormationManager(2.0, 1.0);
        collisionAvoidance = new CollisionAvoidance(10.0, 2.0);

        environment = fileLoaded 
                    ? new Environment(Double.parseDouble(props.getProperty("envWidth", "50.0")),
                                      Double.parseDouble(props.getProperty("envHeight", "50.0")),
                                      Double.parseDouble(props.getProperty("envDepth", "50.0")))
                    : new Environment(50.0, 50.0, 50.0);

        logger = new Logger("positions.csv", "metrics.txt", 0.5);

        Matrix3x3 inertia = new Matrix3x3(new double[][]{{0.02,0,0},{0,0.02,0},{0,0,0.04}});
        Matrix3x3 invInertia = new Matrix3x3(new double[][]{{50,0,0},{0,50,0},{0,0,25}});

        // Load initial positions from file
        if (new java.io.File("drone_initial_positions.txt").exists()) {
            java.util.List<String> posProblems = InputValidator.validatePositions(
                    "drone_initial_positions.txt", environment.getWidth(), environment.getHeight(), environment.getDepth());
            if (!posProblems.isEmpty()) {
                throw new IOException("Invalid input file(s):\n - " + String.join("\n - ", posProblems));
            }
        }
        List<Vector3D> initialPositions = loadDronePositions("drone_initial_positions.txt", numberOfDrones, environment);

        for (int i = 0; i < numberOfDrones; i++) {
            Drone drone = new Drone(1.0, inertia, invInertia);
            drone.setPosition(initialPositions.get(i));
            fleet.add(drone);
        }

        // --- NEW: Get user input for one drone ---
        Scanner sc = new Scanner(System.in);
        System.out.println("Enter the index of the drone to control (0 to " + (numberOfDrones - 1) + "):");
        userDroneIndex = sc.nextInt();
        System.out.println("Enter desired X position:");
        double x = sc.nextDouble();
        System.out.println("Enter desired Y position:");
        double y = sc.nextDouble();
        System.out.println("Enter desired Z position:");
        double z = sc.nextDouble();
        userDroneTarget = new Vector3D(x, y, z);
    }

    public void run() {
        Vector3D fleetTarget = new Vector3D(10, 10, 10);

        while (currentTime <= totalSimulationTime) {
            comms.updateCommunication(fleet, logger);

            Vector3D[] formationForces = formationManager.computeFormationForces(fleet, 5.0);
            Vector3D[] repulsionForces = collisionAvoidance.computeRepulsiveForces(fleet);

            List<Vector3D> thrustLog = new ArrayList<>();

            for (int i = 0; i < fleet.size(); i++) {
                Drone drone = fleet.get(i);

                // If this is the user-controlled drone, use the input target
                Vector3D target = (i == userDroneIndex) ? userDroneTarget : fleetTarget;

                Controller.ControlOutput control = controller.computeControl(
                        drone.getPosition(),
                        drone.getVelocity(),
                        drone.getRotationMatrix(),
                        drone.getAngularVelocity(),
                        target,
                        new Vector3D(0, 0, 0),
                        0.0
                );
                Vector3D thrustWorld = drone.getRotationMatrix().multiply(control.thrust);
                Vector3D totalForce = thrustWorld.add(formationForces[i]).add(repulsionForces[i]);
                drone.update(totalForce, control.torque, dt);
                environment.enforceBounds(drone);

                thrustLog.add(totalForce);
            }

            logger.logStep(currentTime, fleet, thrustLog);
            currentTime += dt;
            try {
				Thread.sleep(10);//currently 60 FPS. the speed.
			} catch (InterruptedException e) {
				// TODO Auto-generated catch block
				e.printStackTrace();
			} 
        }

        logger.computeMetrics(fleet);
        logger.savePositions();

        System.out.println("Simulation done! Metrics and positions saved.");
    }

    // --- loadDronePositions method remains the same as your current code ---
    private List<Vector3D> loadDronePositions(String filePath, int numberOfDrones, Environment env) {
        List<Vector3D> positions = new ArrayList<>();
        Properties posProps = new Properties();

        try (FileInputStream fis = new FileInputStream(filePath)) {
            posProps.load(fis);
            System.out.println("Drone positions loaded from file: " + filePath);

            for (int i = 0; i < numberOfDrones; i++) {
                String key = "drone" + i;
                if (posProps.containsKey(key)) {
                    String[] coords = posProps.getProperty(key).split(",");
                    double x = Math.min(Math.max(Double.parseDouble(coords[0]), 0), env.getWidth());
                    double y = Math.min(Math.max(Double.parseDouble(coords[1]), 0), env.getHeight());
                    double z = Math.min(Math.max(Double.parseDouble(coords[2]), 0), env.getDepth());
                    positions.add(new Vector3D(x, y, z));
                } else {
                    // Random position if missing in file
                    double x = Math.random() * env.getWidth();
                    double y = Math.random() * env.getHeight();
                    double z = Math.random() * env.getDepth();
                    positions.add(new Vector3D(x, y, z));
                }
            }

        } catch (IOException e) {
            System.out.println("Drone positions file not found. Using random positions.");
            for (int i = 0; i < numberOfDrones; i++) {
                double x = Math.random() * env.getWidth();
                double y = Math.random() * env.getHeight();
                double z = Math.random() * env.getDepth();
                positions.add(new Vector3D(x, y, z));
            }
        }

        return positions;
    }
    public void setUserDroneTarget(Vector3D t) {
        this.userDroneTarget = t;
    }
    public int getUserDroneIndex() {return userDroneIndex; }
    public List<Drone> getFleet() {
        return fleet;
    }
    public boolean[][] getCommunicationMatrix() {
        return comms.getCommunicationMatrix();
    }
    public Environment getEnvironment() {return (this.environment);}
    public static void main(String[] args) {
        try {
            new Simulator().run();
        } catch (IOException e) {
            e.printStackTrace();
        }
    }
}