package Container.controller;
/*The DroneController class’s job is just to compute control outputs (thrust + torque) based on the current state and desired state.
It shouldn’t worry about how the controller is created in your simulation, because that’s part of the simulation setup.
*/
/*The controller computes two main outputs:
Thrust → how much force the drone should generate along its body axes.
Torque → how much rotational force (roll, pitch, yaw) the drone should apply. */
import java.io.FileInputStream;
import java.io.IOException;
import Container.model.Vector3D;
import Container.model.Matrix3x3;
//i've added this IOException bcz our file can throw an error (eg if it doesn't exist) but we dont need to add try catch block in controller
//we'll do that in our main simulation code(where we'll create the controller class object)
import java.util.Properties;

public class Controller {
	//PD is proportional derivative control
	//kp is proportional gain it tells us how strongly the controller reacts to the target position
	// kd is derivative gain provides the right damping of the motion so as to not overshoot using velocity (basically tells us controller how fast to move)
	//position gains (PD control)
	    private double kpPos;
	    private double kdPos;
       //orientation gains (PD control)
	    private double kpOrient;
	    private double kdOrient;

	    private double mass;  

	    //the constructor will read the values of parameters inclusing kp and kd from a txt file named "drone_input.txt"
	    // InputFilePath is just a placeholder for when we'll instantiate Controller class in our main code
	    public Controller(String InputFilePath) throws IOException {  
	    	//when you create a Controller object in your main simulation code, you just pass the filename once. eg in this case
	    	//drone_input.txt... whatever names we give to files of other drones
	    	//we'll just add those names in the constructor at the time of making a Controller object so that the WHOLE CONTROLLER CLASS
	    	//WORKS ACCORDING TO VALUES OF THAT PARTICULAR FILE we don't have to change the controller code this way
	    	//for example
	    	//Controller c1 = new Controller("drone1.txt");
	    	//Controller c2 = new Controller("drone2.txt");
	    	//Controller c3 = new Controller("drone3.txt");
	        Properties p = new Properties();
	        //Properties is a built-in class which can read key-value pairs from our files
	        //when we load file using Properties object it reads values in our file as key-value pair (key being eg mass and value being its numeric value
	        FileInputStream fis = new FileInputStream(InputFilePath);
	        p.load(fis);
	        // Read parameters from file
	        this.mass     = Double.parseDouble(p.getProperty("mass", "1.0"));
	        this.kpPos    = Double.parseDouble(p.getProperty("kpPos", "2.0"));
	        this.kdPos    = Double.parseDouble(p.getProperty("kdPos", "1.0"));
	        this.kpOrient = Double.parseDouble(p.getProperty("kpOrient", "4.0"));
	        this.kdOrient = Double.parseDouble(p.getProperty("kdOrient", "1.5"));
	        //I've included default values in this code so if for some reason the values can't be read from the file
	        //we'll still have default values we can use to compute stuff
	        fis.close();
	    }
//calculating thrust and torque for a single frone as of now
	    public ControlOutput computeControl       //ControlOutput is the return type
	    (
	    		//below are all 7 inputs that controller will need
	    		Vector3D position,
	    		Vector3D velocity, 
	    		Matrix3x3 rotationMatrix,
	            Vector3D angularVelocity,
	            //till this, all these are our drone's current position states
	            Vector3D desiredPosition,
	            Vector3D desiredVelocity,
	            double desiredYaw
	            //these three are our desired states
	            //controller will get all these from simulator
	    ) {
	    	//all these formulas are in our CEP document
	       //position error
	        Vector3D ePos = desiredPosition.subtract(position);  //using the functions defined in our toolkit
	        Vector3D eVel = desiredVelocity.subtract(velocity);   // this is basically desiredVelocity-velocity

	      //desired acceleration (PD control)
	        Vector3D desiredAcc = ePos.scale(kpPos).add(eVel.scale(kdPos));  // and this is ePos*kpPos + eVel*kdPos

	        // gravity compensation
	        Vector3D gravity = new Vector3D(0, 0, -9.81);
	        desiredAcc = desiredAcc.add(gravity);

	     //converting desired acceleration to thrust direction
	        Vector3D desiredThrustWorld = desiredAcc.scale(mass);

	        // converting world frame to body frame
	        Vector3D thrustBody = rotationMatrix.transpose().multiply(desiredThrustWorld);

	        double thrustZ = Math.max(0, thrustBody.z); //Math.max is a built in function in Java which returns the
	        //greater of the 2 numbers bcz we need to avoid negative thrust so in case of negative thrust Math.max will 
	        //return 0 so the drone doesn't perform impossible motion i.e pushing air up
	        Vector3D thrust = new Vector3D(0, 0, thrustZ);
	        //now the pat below is for rotational motion(orientation) and this part calculates the torque 
	        //the part above this was for translational motion(thrust)

	        //orientation control
	        double ax = desiredAcc.x;
	        double ay = desiredAcc.y;
	        double az = desiredAcc.z + 9.81; // remove gravity for tilt

	        double desiredRoll  = ay / 9.81;
	        double desiredPitch = -ax / 9.81;

	        Vector3D currentEuler = extractEulerAngles(rotationMatrix);
	        Vector3D desiredEuler = new Vector3D(desiredRoll, desiredPitch, desiredYaw);
	        Vector3D eOrient = desiredEuler.subtract(currentEuler);

	        //angular velocity error
	        Vector3D desiredAngVel = new Vector3D(0, 0, 0);  //here we made a new Vector3D object
	        Vector3D eAngVel = desiredAngVel.subtract(angularVelocity); //this is the error in angular velocity

	        //torque (PD control)
	        Vector3D torque = eOrient.scale(kpOrient).add(eAngVel.scale(kdOrient));

	        return new ControlOutput(thrust, torque);  //now these 2 are our final outputs
	    }

	    private Vector3D extractEulerAngles(Matrix3x3 R) {
	    	//in this function, we're converting our 3d values which are in matrix form to euler's angles (roll, pitch and yaw) 
	    	//these are used mostly in formulas thats why
	    	//Roll (ϕ) → rotation around X-axis
	    	//Pitch (θ) → rotation around Y-axis
	    	//Yaw (ψ) → rotation around Z-axis
	    	//R.data[i][j] refers to the element at row i, column j of the rotation matrix.
	        double pitch = Math.asin(-R.data[2][0]);
	        double roll  = Math.atan2(R.data[2][1], R.data[2][2]);  
	        double yaw   = Math.atan2(R.data[1][0], R.data[0][0]);
	        return new Vector3D(roll, pitch, yaw); //Creates a new Vector3D object: new Vector3D(roll, pitch, yaw)
	    }
//ControlOutput is just a container containing out 2 outputs, makes the function call easier
	    public static class ControlOutput {
	        public Vector3D thrust;   // in body frame
	        public Vector3D torque;   // in body frame

	        public ControlOutput(Vector3D thrust, Vector3D torque) {
	            this.thrust = thrust;
	            this.torque = torque;
	        }
	    }
	}