package Container.model;
import Container.model.Vector3D;

public class DroneState {
    public Vector3D position;
    public Vector3D velocity;
    public Vector3D angles;
    public Vector3D angularVelocity;

    public DroneState(Vector3D pos, Vector3D vel, Vector3D ang, Vector3D angVel) {
        this.position = pos;
        this.velocity = vel;
        this.angles = ang;
        this.angularVelocity = angVel;
    }
    public void setDronePosition(Vector3D pos) {position=pos;}
    public void setDroneVelocity(Vector3D vel) {velocity=vel;}
}