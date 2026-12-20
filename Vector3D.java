package Container.model;

public class Vector3D 
{
	    public double x;
	    public double y;
	    public double z;

	    //constructor
	    public Vector3D(double x, double y, double z) {
	        this.x = x;
	        this.y = y;
	        this.z = z;
	    }

	    //adds another vector to this one (v1 + v2). 
	    public Vector3D add(Vector3D other) {
	        return new Vector3D(this.x + other.x, this.y + other.y, this.z + other.z);
	    }

	    //subtracts another vector from this one (v1 - v2). 
	    public Vector3D subtract(Vector3D other) {
	        return new Vector3D(this.x - other.x, this.y - other.y, this.z - other.z);
	    }

	    //mltiplies the vector by a scalar (v * s). 
	    public Vector3D scale(double scalar) {
	        return new Vector3D(this.x * scalar, this.y * scalar, this.z * scalar);
	    }

	    //computes the dot product (v1 . v2). 
	    public double dotProduct(Vector3D other) {
	        return this.x * other.x + this.y * other.y + this.z * other.z;
	    }

	    //computes the cross product (v1 x v2), crucial for torque and angular momentum. 
	    public Vector3D crossProduct(Vector3D other) {
	        double newX = this.y * other.z - this.z * other.y;
	        double newY = this.z * other.x - this.x * other.z;
	        double newZ = this.x * other.y - this.y * other.x;
	        return new Vector3D(newX, newY, newZ);
	    }
	    
	    //computes the magnitude (length) of the vector ||v||. 
	    public double magnitude() {
	        return Math.sqrt(this.dotProduct(this)); //will be using built in library here
	    }

	    //returns a vector of magnitude 1 in the same direction. 
	    public Vector3D normalize() {
	        double mag = magnitude();
	        if (mag == 0) return new Vector3D(0, 0, 0);
	        return scale(1.0 / mag);
	    }
	    
	    @Override
	    public String toString() {
	        return String.format("(%.4f, %.4f, %.4f)", x, y, z);
	    }
	}






	