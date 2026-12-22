package Container.model;

import java.io.FileWriter;
import java.io.IOException;
import java.util.List;

public class Logger {

    private String positionsFile;
    private String metricsFile;
    private double collisionDistance; // minimum allowed distance before collision counts
    private int totalMessages = 0;
    private int successfulMessages = 0;

    private StringBuilder positionsData; // stores CSV data per timestep

    public Logger(String positionsFile, String metricsFile, double collisionDistance) {
        this.positionsFile = positionsFile;
        this.metricsFile = metricsFile;
        this.collisionDistance = collisionDistance;
        positionsData = new StringBuilder();
        // Add CSV header
        positionsData.append("time,droneID,posX,posY,posZ,velX,velY,velZ,thrustZ\n");
    }

    /**
     * Log the state of all drones at a single timestep
     * @param time current simulation time
     * @param drones list of Drone objects
     * @param thrusts list of thrust vectors corresponding to each drone
     */
    public void logStep(double time, List<Drone> drones, List<Vector3D> thrusts) {
        for (int i = 0; i < drones.size(); i++) {
            Drone d = drones.get(i);
            Vector3D p = d.getPosition();
            Vector3D v = d.getVelocity();
            double thrustZ = thrusts.get(i).z;
            positionsData.append(String.format("%.3f,%d,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f\n",
                    time, i, p.x, p.y, p.z, v.x, v.y, v.z, thrustZ));
        }
    }

    /**
     * Compute system-level metrics after the simulation
     * @param drones list of Drone objects
     */
    public void computeMetrics(List<Drone> drones) {
        int N = drones.size();
        double totalDistance = 0;
        int collisionCount = 0;

        for (int i = 0; i < N; i++) {
            Vector3D pi = drones.get(i).getPosition();
            for (int j = i + 1; j < N; j++) {
                Vector3D pj = drones.get(j).getPosition();
                double dist = pi.subtract(pj).magnitude();
                totalDistance += dist;

                if (dist < collisionDistance) {
                    collisionCount++;
                }
            }
        }

        double avgSpacing = totalDistance / (N * (N - 1) / 2.0);
        double commSuccessRate = (totalMessages == 0) ? 1.0 : ((double) successfulMessages / totalMessages);

        // Write metrics to file
        try (FileWriter fw = new FileWriter(metricsFile)) {
            fw.write(String.format("Average Spacing: %.4f\n", avgSpacing));
            fw.write(String.format("Collision Count: %d\n", collisionCount));
            fw.write(String.format("Communication Success Rate: %.4f\n", commSuccessRate));
        } catch (IOException e) {
            e.printStackTrace();
        }
    }

    /**
     * Save all logged positions to CSV
     */
    public void savePositions() {
        try (FileWriter fw = new FileWriter(positionsFile)) {
            fw.write(positionsData.toString());
        } catch (IOException e) {
            e.printStackTrace();
        }
    }

    /**
     * Call this whenever a message is sent
     */
    public void registerMessage(boolean success) {
        totalMessages++;
        if (success) successfulMessages++;
    }
    public int getTotalMessages() {
        return totalMessages;
    }

    public int getSuccessfulMessages() {
        return successfulMessages;
    }

}
