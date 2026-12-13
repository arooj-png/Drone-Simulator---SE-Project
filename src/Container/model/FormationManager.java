package Container.model;


import java.util.List;

public class FormationManager {

    private double kPos;  // proportional gain for position
    private double kVel;  // proportional gain for velocity

    public FormationManager(double kPos, double kVel) {
        this.kPos = kPos;
        this.kVel = kVel;
    }

    /**
     * Compute formation force for each drone based on neighbors
     * @param drones list of all drones
     * @param communicationRange max distance to consider neighbor
     * @return array of Vector3D forces for each drone
     */
    public Vector3D[] computeFormationForces(List<Drone> drones, double communicationRange) {
        int N = drones.size();
        Vector3D[] forces = new Vector3D[N];

        for (int i = 0; i < N; i++) {
            Vector3D Fi = new Vector3D(0, 0, 0); // start with zero force
            Drone di = drones.get(i);

            for (int j = 0; j < N; j++) {
                if (i == j) continue;

                Drone dj = drones.get(j);
                Vector3D pi = di.getPosition();
                Vector3D pj = dj.getPosition();

                if (pi.subtract(pj).magnitude() <= communicationRange) {
                    Vector3D posDiff = pi.subtract(pj).scale(kPos);
                    Vector3D velDiff = di.getVelocity().subtract(dj.getVelocity()).scale(kVel);
                    Fi = Fi.subtract(posDiff.add(velDiff));
                }
            }

            forces[i] = Fi;
        }

        return forces;
    }
}