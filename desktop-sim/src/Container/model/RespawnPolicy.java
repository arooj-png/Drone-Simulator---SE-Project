package Container.model;

/** Alternative policy: put the drone back at the centre of the volume, at rest. */
public class RespawnPolicy implements BoundaryPolicy {
    @Override
    public void apply(Drone drone, Environment env) {
        drone.setPosition(new Vector3D(env.getWidth() / 2.0, env.getHeight() / 2.0, env.getDepth() / 2.0));
        drone.setVelocity(new Vector3D(0, 0, 0));
    }
}
