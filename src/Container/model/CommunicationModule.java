package Container.model;

import java.util.List;
import java.util.Random;

public class CommunicationModule {

    private double communicationRange;     //range kitni hai
    private double packetLossProbability;  //signal loss honay ka chance
    private Random random;

    // >>> ADDED: connectivity matrix for drawing communication lines
    private boolean[][] connectivity;

    public CommunicationModule(double communicationRange, double packetLossProbability) {
        this.communicationRange = communicationRange;
        this.packetLossProbability = packetLossProbability;
        this.random = new Random();
    }

    // >>> ADDED: getter for communication matrix
    public boolean[][] getCommunicationMatrix() {
        return connectivity;
    }

    //logger ko parameters mein add kiya hai metrics record karnay ke liye
    public void updateCommunication(List<Drone> fleet, Logger logger) 
    {
        // >>> ADDED: initialize connectivity matrix for this step
        int n = fleet.size();
        connectivity = new boolean[n][n];

        //puranay neighbor data clear karo har naye step pe
        for (Drone d : fleet) 
        {
            d.clearNeighbors();
        }

        //pass walay drones ke darmiyan data exchange karo
        for (Drone sender : fleet) {
            for (Drone receiver : fleet) 
            {
                //drone apnay aap se baat nahi kar sakta
                if (sender == receiver)
                    continue;

                //dono drones ka darmyan fasla check
                double distance = sender.getPosition().subtract(receiver.getPosition()).magnitude();

                //agar drones range ke andar hain toh message bhejo
                if (distance <= communicationRange)
                {
                    //check karo ke signal sahi pohncha ya loss ho gaya
                    boolean success = transmissionSuccessful();

                    //logger mein result register karo (success rate ke liye)
                    logger.registerMessage(success);

                    if (success) 
                    {
                        //agar success hua toh receiver ko sender ka data dena
                        receiver.addNeighbor(sender.getPosition(), sender.getVelocity());

                        // >>> ADDED: mark communication success in matrix
                        int a = fleet.indexOf(sender);
                        int b = fleet.indexOf(receiver);
                        connectivity[a][b] = true;
                        connectivity[b][a] = true;
                    }
                }
            }
        }
    }

    //stochastic model jo ke randomly decide karta ke packet pohncha ya nahi
    private boolean transmissionSuccessful()
    {
        return random.nextDouble() > packetLossProbability;
    }
 
}

/*
The DroneController class’s job is just to compute control outputs (thrust + torque) 
based on the current state and desired state.
It shouldn’t worry about how the controller is created in your simulation, 
because that’s part of the simulation setup.
*/

/*
The controller computes two main outputs:
Thrust → how much force the drone should generate along its body axes.
Torque → how much rotational force (roll, pitch, yaw) the drone should apply.
*/
