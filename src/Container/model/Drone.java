package Container.model;
import java.util.ArrayList;
import java.util.List;

public class Drone {

    // ------------------------------------------------------------
    // DRONE PHYSICAL PARAMETERS
    // ------------------------------------------------------------
    private double mass;               // kg
    private Matrix3x3 inertia;         // inertia matrix
    private Matrix3x3 inertiaInv;      // inverse inertia matrix

    // ------------------------------------------------------------
    // DRONE STATE VARIABLES
    // ------------------------------------------------------------
    private Vector3D position;         // world position (x, y, z)
    private Vector3D velocity;         // world velocity
    private Vector3D angles;           // roll, pitch, yaw
    private Vector3D angularVelocity;  // body angular velocity

    // ------------------------------------------------------------
    // CONSTRUCTOR
    // ------------------------------------------------------------
    public Drone(double mass, Matrix3x3 inertia, Matrix3x3 inertiaInv) {
        this.mass = mass;
        this.inertia = inertia;
        this.inertiaInv = inertiaInv;

        // initial state (at rest)
        this.position = new Vector3D(0, 0, 0);
        this.velocity = new Vector3D(0, 0, 0);
        this.angles = new Vector3D(0, 0, 0);
        this.angularVelocity = new Vector3D(0, 0, 0);
    }

    // ------------------------------------------------------------
    // UPDATE DRONE DYNAMICS (PHYSICS ONLY)
    // ------------------------------------------------------------
    public void update(Vector3D thrustBody, Vector3D torqueBody, double dt) {

        // --- 1. Rotation matrix (body → world) ---
        Matrix3x3 R = rotationMatrix(angles);

        // --- 2. Convert thrust to world frame ---
        Vector3D thrustWorld = R.multiply(thrustBody);

        // --- 3. Compute aerodynamic drag ---
        double kDrag = 0.1; // drag coefficient (tune as needed)
        Vector3D F_aero = velocity.scale(-kDrag); // opposes current velocity

        // --- 4. Linear acceleration (F = m a) including thrust, drag, and gravity ---
        Vector3D acceleration = new Vector3D(
            (thrustWorld.x + F_aero.x) / mass,
            (thrustWorld.y + F_aero.y) / mass,
            (thrustWorld.z + F_aero.z) / mass - 9.81
        );

        // --- 5. Integrate linear motion (Euler integration) ---
        velocity = velocity.add(acceleration.scale(dt));
        position = position.add(velocity.scale(dt));

        // --- 6. Angular acceleration (rigid body dynamics) ---
        // I ω̇ = τ − ω × (I ω)
        Vector3D Iw = inertia.multiply(angularVelocity);
        Vector3D gyroTerm = angularVelocity.crossProduct(Iw);
        Vector3D angularAcceleration = inertiaInv.multiply(torqueBody.subtract(gyroTerm));

        // --- 7. Integrate angular motion ---
        angularVelocity = angularVelocity.add(angularAcceleration.scale(dt));
        angles = angles.add(angularVelocity.scale(dt));
    }

    // ------------------------------------------------------------
    // ROTATION MATRIX FROM ROLL, PITCH, YAW
    // ------------------------------------------------------------
    private Matrix3x3 rotationMatrix(Vector3D a) {
        double roll = a.x;
        double pitch = a.y;
        double yaw = a.z;

        double cr = Math.cos(roll),  sr = Math.sin(roll);
        double cp = Math.cos(pitch), sp = Math.sin(pitch);
        double cy = Math.cos(yaw),   sy = Math.sin(yaw);

        return new Matrix3x3(new double[][] {
            { cy*cp,  cy*sp*sr - sy*cr,  cy*sp*cr + sy*sr },
            { sy*cp,  sy*sp*sr + cy*cr,  sy*sp*cr - cy*sr },
            { -sp,    cp*sr,               cp*cr }
        });
    }

    // ------------------------------------------------------------
    // GETTERS (FOR SIMULATOR / CONTROLLER)
    // ------------------------------------------------------------
    public Vector3D getPosition() { return position; }
    public Vector3D getVelocity() { return velocity; }
    public Vector3D getAngles()   { return angles; }
    public Vector3D getAngularVelocity() { return angularVelocity; }
    public Matrix3x3 getRotationMatrix() { return rotationMatrix(angles); }

    // ------------------------------------------------------------
    // NEIGHBOR DATA SECTION (FOR COMMUNICATION)
    // ------------------------------------------------------------
    
    /** Inner class representing information from a nearby drone. */
    public static class NeighborData {
        public final Vector3D position;
        public final Vector3D velocity;

        public NeighborData(Vector3D p, Vector3D v) {
            this.position = p;
            this.velocity = v;
        }
    }

    private List<NeighborData> neighbors = new ArrayList<>();

    public void addNeighbor(Vector3D p, Vector3D v) {
        this.neighbors.add(new NeighborData(p, v));
    }

    public void clearNeighbors() {
        this.neighbors.clear();
    }

    public List<NeighborData> getNeighbors() {
        return neighbors;
    }
 // -----------------------------
 // POSITION & VELOCITY ACCESS
 // -----------------------------
 

 public void setPosition(Vector3D position) {
     this.position = position;
 }

 public void setVelocity(Vector3D velocity) {
     this.velocity = velocity;
 }

}