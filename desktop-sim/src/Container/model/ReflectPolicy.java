package Container.model;

/** Default policy: damped reflection of the velocity component that crossed a wall. */
public class ReflectPolicy implements BoundaryPolicy {
    @Override
    public void apply(Drone drone, Environment env) {
        Vector3D p = drone.getPosition();
        Vector3D v = drone.getVelocity();
        double vx = v.x, vy = v.y, vz = v.z;
        if (p.x <= 0 || p.x >= env.getWidth())  vx = -vx * 0.1;
        if (p.y <= 0 || p.y >= env.getHeight()) vy = -vy * 0.1;
        if (p.z <= 0 || p.z >= env.getDepth())  vz = -vz * 0.1;
        drone.setVelocity(new Vector3D(vx, vy, vz));
    }
}
