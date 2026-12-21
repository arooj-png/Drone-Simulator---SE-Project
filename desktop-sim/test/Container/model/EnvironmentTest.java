package Container.model;

import static org.junit.Assert.*;
import org.junit.Test;

public class EnvironmentTest {
    private static Drone droneAt(double x, double y, double z, Vector3D v) {
        Matrix3x3 i = Matrix3x3.identity();
        Drone d = new Drone(1.0, i, i);
        d.setPosition(new Vector3D(x, y, z));
        d.setVelocity(v);
        return d;
    }
    @Test public void insideDroneIsUntouched() {
        Environment env = new Environment(50, 50, 50);
        Drone d = droneAt(10, 10, 10, new Vector3D(1, 1, 1));
        env.enforceBounds(d);
        assertEquals(10, d.getPosition().x, 1e-9); assertEquals(1, d.getVelocity().x, 1e-9);
    }
    @Test public void reflectPolicyClampsAndDampsVelocity() {
        Environment env = new Environment(50, 50, 50);
        Drone d = droneAt(51, 10, 10, new Vector3D(2, 0, 0));
        env.enforceBounds(d);
        assertEquals(50, d.getPosition().x, 1e-9);
        assertEquals(-0.2, d.getVelocity().x, 1e-9);
    }
    @Test public void respawnPolicyMovesDroneToCentreAtRest() {
        Environment env = new Environment(50, 50, 50);
        env.setBoundaryPolicy(new RespawnPolicy());
        Drone d = droneAt(-3, 10, 10, new Vector3D(2, 0, 0));
        env.enforceBounds(d);
        assertEquals(25, d.getPosition().x, 1e-9); assertEquals(0, d.getVelocity().x, 1e-9);
    }
    @Test public void legacySetRespawnModeStillWorks() {
        Environment env = new Environment(50, 50, 50);
        env.setRespawnMode(true);
        Drone d = droneAt(60, 60, 60, new Vector3D(1, 1, 1));
        env.enforceBounds(d);
        assertEquals(25, d.getPosition().y, 1e-9);
    }
}
