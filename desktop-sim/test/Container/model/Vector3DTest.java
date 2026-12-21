package Container.model;

import static org.junit.Assert.*;
import org.junit.Test;

public class Vector3DTest {
    private static final double EPS = 1e-9;

    @Test public void addAndSubtract() {
        Vector3D r = new Vector3D(1, 2, 3).add(new Vector3D(4, 5, 6));
        assertEquals(5, r.x, EPS); assertEquals(7, r.y, EPS); assertEquals(9, r.z, EPS);
        Vector3D s = r.subtract(new Vector3D(1, 2, 3));
        assertEquals(4, s.x, EPS); assertEquals(5, s.y, EPS); assertEquals(6, s.z, EPS);
    }
    @Test public void scaleAndMagnitude() {
        Vector3D v = new Vector3D(3, 4, 0).scale(2);
        assertEquals(10.0, v.magnitude(), EPS);
    }
    @Test public void dotProduct() {
        assertEquals(32.0, new Vector3D(1, 2, 3).dotProduct(new Vector3D(4, 5, 6)), EPS);
    }
    @Test public void crossProductOfAxesIsThirdAxis() {
        Vector3D r = new Vector3D(1, 0, 0).crossProduct(new Vector3D(0, 1, 0));
        assertEquals(0, r.x, EPS); assertEquals(0, r.y, EPS); assertEquals(1, r.z, EPS);
    }
    @Test public void normalizeGivesUnitLength() {
        assertEquals(1.0, new Vector3D(2, -3, 6).normalize().magnitude(), EPS);
    }
    @Test public void normalizeZeroVectorStaysZero() {
        assertEquals(0.0, new Vector3D(0, 0, 0).normalize().magnitude(), EPS);
    }
}
