package Container.model;

public class Environment {

    // Mathematical bounds of the simulation space
    private final double width;
    private final double height;
    private final double depth;

    // true  = reposition inside bounds (center)
    // false = reflect velocity
    private boolean respawnMode = false;

    public Environment(double width, double height, double depth) {
        this.width = width;
        this.height = height;
        this.depth = depth;
    }

    // Allow switching boundary-handling strategy
    public void setRespawnMode(boolean mode) {
        this.respawnMode = mode;
    }

    // Checks mathematical constraint
    public boolean isWithinBoundary(Vector3D p) {
        return (p.x >= 0 && p.x <= width) &&
               (p.y >= 0 && p.y <= height) &&
               (p.z >= 0 && p.z <= depth);
    }

    private Vector3D clampPosition(Vector3D p) {
        return new Vector3D(
            Math.max(0, Math.min(p.x, width)),
            Math.max(0, Math.min(p.y, height)),
            Math.max(0, Math.min(p.z, depth))
        );
    }

    private Vector3D reflectVelocity(Vector3D p, Vector3D v) {
        double vx = v.x;
        double vy = v.y;
        double vz = v.z;

        if (p.x <= 0 || p.x >= width)  vx = -vx*0.1;//looses energy per bounce
        if (p.y <= 0 || p.y >= height) vy = -vy*0.1;
        if (p.z <= 0 || p.z >= depth)  vz = -vz*0.1;

        return new Vector3D(vx, vy, vz);
    }

    private Vector3D respawnInsideBounds() {
        return new Vector3D(width / 2.0, height / 2.0, depth / 2.0);
    }

    /**
     * Enforces physical boundary constraints directly on Drone
     */
    public void enforceBounds(Drone drone) {

        Vector3D position = drone.getPosition();
        Vector3D velocity = drone.getVelocity();

        if (!isWithinBoundary(position)) {

            if (respawnMode) {
                drone.setPosition(respawnInsideBounds());
                drone.setVelocity(new Vector3D(0, 0, 0));
                return;
            } else {
                Vector3D correctedVelocity =
                        reflectVelocity(position, velocity);
                drone.setVelocity(correctedVelocity);
            }
        }

        drone.setPosition(clampPosition(position));
    }

    public double getWidth() { return width; }
    public double getHeight() { return height; }
    public double getDepth() { return depth; }

    
}