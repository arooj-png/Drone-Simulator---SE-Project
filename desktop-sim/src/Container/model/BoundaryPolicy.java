package Container.model;

/** Strategy interface: what happens when a drone leaves the simulation volume (Week 11: protected variations). */
public interface BoundaryPolicy {
    /** Apply the policy to a drone that is OUTSIDE the bounds. */
    void apply(Drone drone, Environment env);
}
