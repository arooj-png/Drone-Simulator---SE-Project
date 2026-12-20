package Container.model;
import java.util.List;

public class CollisionAvoidance {

    private double kRep;  // repulsion gain
    private double safeDistance; // minimum allowed distance before repulsion

    public CollisionAvoidance(double kRep, double safeDistance) {
        this.kRep = kRep;
        this.safeDistance = safeDistance;
    }

    /**
     * Compute repulsive forces for all drones
     * @param drones list of Drone objects
     * @return array of Vector3D repulsive forces corresponding to each drone
     */
    public Vector3D[] computeRepulsiveForces(List<Drone> drones) {
        int N = drones.size();
        Vector3D[] forces = new Vector3D[N];

        // Initialize forces to zero
        for (int i = 0; i < N; i++) {
            forces[i] = new Vector3D(0, 0, 0);
        }

        // Compute repulsive forces
        for (int i = 0; i < N; i++) {
            Vector3D pi = drones.get(i).getPosition();
            for (int j = 0; j < N; j++) {
                if (i == j) continue;
                Vector3D pj = drones.get(j).getPosition();
                Vector3D diff = pi.subtract(pj);
                double dist = diff.magnitude();

                if (dist < safeDistance && dist > 1e-6) { // avoid division by zero
                    Vector3D repForce = diff.scale(kRep / Math.pow(dist, 3));
                    forces[i] = forces[i].add(repForce);
                }
            }
        }

        return forces;
    }
}