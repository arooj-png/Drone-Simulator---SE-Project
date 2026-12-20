package Container.model;

public class Environment {

    // Mathematical bounds of the simulation space
    private final double width;
    private final double height;
    private final double depth;

    // true  = reposition inside bounds (center)
    // false = reflect velocity
    private BoundaryPolicy policy = new ReflectPolicy();

    public Environment(double width, double height, double depth) {
        this.width = width;
        this.height = height;
        this.depth = depth;
    }

    // Allow switching boundary-handling strategy
    public void setRespawnMode(boolean mode) {
        this.policy = mode ? new RespawnPolicy() : new ReflectPolicy();
    }

    public void setBoundaryPolicy(BoundaryPolicy policy) {
        this.policy = policy;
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

    /**
     * Enforces physical boundary constraints directly on Drone
     */
    public void enforceBounds(Drone drone) {

        Vector3D position = drone.getPosition();

        if (!isWithinBoundary(position)) {
            policy.apply(drone, this);
        }

        // always re-read: a policy may have moved the drone
        drone.setPosition(clampPosition(drone.getPosition()));
    }

    public double getWidth() { return width; }
    public double getHeight() { return height; }
    public double getDepth() { return depth; }

    
}