package Container.model;

import static org.junit.Assert.*;
import org.junit.Test;

public class Matrix3x3Test {
    private static final double EPS = 1e-9;

    @Test public void identityLeavesVectorUnchanged() {
        Vector3D r = Matrix3x3.identity().multiply(new Vector3D(1, 2, 3));
        assertEquals(1, r.x, EPS); assertEquals(2, r.y, EPS); assertEquals(3, r.z, EPS);
    }
    @Test public void transposeSwapsRowsAndColumns() {
        Matrix3x3 m = new Matrix3x3(new double[][]{{1,2,3},{4,5,6},{7,8,9}}).transpose();
        assertEquals(4, m.data[0][1], EPS); assertEquals(2, m.data[1][0], EPS);
    }
    @Test public void matrixProductWithIdentity() {
        Matrix3x3 a = new Matrix3x3(new double[][]{{1,2,3},{4,5,6},{7,8,9}});
        Matrix3x3 p = a.multiply(Matrix3x3.identity());
        for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) assertEquals(a.data[i][j], p.data[i][j], EPS);
    }
    @Test public void rotationByNinetyDegreesAboutZ() {
        Matrix3x3 rz = new Matrix3x3(new double[][]{{0,-1,0},{1,0,0},{0,0,1}});
        Vector3D r = rz.multiply(new Vector3D(1, 0, 0));
        assertEquals(0, r.x, EPS); assertEquals(1, r.y, EPS);
    }
    @Test public void rotationTransposeIsInverse() {
        Matrix3x3 rz = new Matrix3x3(new double[][]{{0,-1,0},{1,0,0},{0,0,1}});
        Matrix3x3 i = rz.transpose().multiply(rz);
        assertEquals(1, i.data[0][0], EPS); assertEquals(0, i.data[0][1], EPS);
    }
    @Test public void skewSymmetricCrossProductEquivalence() {
        Vector3D a = new Vector3D(1, 2, 3), b = new Vector3D(-2, 0.5, 4);
        Vector3D viaMatrix = Matrix3x3.skewSymmetric(a).multiply(b);
        Vector3D viaCross = a.crossProduct(b);
        assertEquals(viaCross.x, viaMatrix.x, EPS); assertEquals(viaCross.y, viaMatrix.y, EPS); assertEquals(viaCross.z, viaMatrix.z, EPS);
    }
    @Test(expected = IllegalArgumentException.class) public void rejectsNon3x3() {
        new Matrix3x3(new double[][]{{1,2},{3,4}});
    }
}
