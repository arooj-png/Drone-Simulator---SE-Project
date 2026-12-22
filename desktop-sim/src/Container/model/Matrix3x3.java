package Container.model;

public class Matrix3x3 {
    public double[][] data; // data[row][column]

    //constructor
    public Matrix3x3(double[][] data) {
        if (data.length != 3 || data[0].length != 3) {
            throw new IllegalArgumentException("Matrix must be 3x3.");
        }
        this.data = data;
    }

    //creates an Identity Matrix (used for initialization). 
    public static Matrix3x3 identity() {
        return new Matrix3x3(new double[][] {
            {1, 0, 0},
            {0, 1, 0},
            {0, 0, 1}
        });
    }

    //multiplies this matrix by another matrix (M1 * M2). 
    public Matrix3x3 multiply(Matrix3x3 other) {
        double[][] result = new double[3][3];
        for (int i = 0; i < 3; i++) { // Rows of M1
            for (int j = 0; j < 3; j++) { // Columns of M2
                for (int k = 0; k < 3; k++) { // Inner product
                    result[i][j] += this.data[i][k] * other.data[k][j];
                }
            }
        }
        return new Matrix3x3(result);
    }

    //multiplies this matrix by a vector (M * v), used to rotate/transform vectors. 
    public Vector3D multiply(Vector3D vector) {
        double x = this.data[0][0] * vector.x + this.data[0][1] * vector.y + this.data[0][2] * vector.z;
        double y = this.data[1][0] * vector.x + this.data[1][1] * vector.y + this.data[1][2] * vector.z;
        double z = this.data[2][0] * vector.x + this.data[2][1] * vector.y + this.data[2][2] * vector.z;
        return new Vector3D(x, y, z);
    }

    //computes the transpose (M^T). Crucial for converting forces between frames.
    public Matrix3x3 transpose() {
        double[][] result = new double[3][3];
        for (int i = 0; i < 3; i++) {
            for (int j = 0; j < 3; j++) {
                result[i][j] = this.data[j][i];
            }
        }
        return new Matrix3x3(result);
    }

    //creates a Skew-Symmetric Matrix from a vector (phi), required for rotational updates. this is used in the approximation R(t+dt) = R(t) * (I + [omega*dt]x).

    public static Matrix3x3 skewSymmetric(Vector3D phi) {
        return new Matrix3x3(new double[][] {
            {0, -phi.z, phi.y},
            {phi.z, 0, -phi.x},
            {-phi.y, phi.x, 0}
        });
    }
    
    // note ke hum implementation for inverse() is complex and can be added later on ok.
    // for now, we can rely on the fact that for rotation matrices (R), the inverse is equal to the transpose (R^-1 = R^T) basically jese maths mein krtay hain.
    // for the inertia tensor (I), MUST calculate the actual inverse,but the I matrix for a drone is usually diagonal, which makes inversion trivial.
};
