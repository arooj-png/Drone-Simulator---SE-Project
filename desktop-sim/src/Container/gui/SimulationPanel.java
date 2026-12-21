package Container.gui;
import java.awt.Color;
import java.awt.Dimension;
import java.awt.Graphics;
import java.awt.Graphics2D;
import java.awt.Image;

import javax.swing.ImageIcon;
import javax.swing.JPanel;
import javax.swing.Timer;

import Container.model.Simulator;
import Container.model.Drone;
import Container.model.Vector3D;

public class SimulationPanel extends JPanel {

    private Image droneImage;
    private Image background;
    final int SIMULATION_PANEL_WIDTH = 500;
    final int SIMULATION_PANEL_HEIGHT = 500;
    private static final double SCALE = 10.0;

    private Simulator simulator;

    private int hitboxOffsetX = 30;
    private int hitboxOffsetY = 30;
    private int cubeSize = 30;
    private int halfCube = cubeSize / 2;
    private int controlledIndex = 0;//which drone user controlled

    public SimulationPanel(Simulator simulator) 
    {
        this.simulator = simulator;
        setPreferredSize(new Dimension(SIMULATION_PANEL_WIDTH, SIMULATION_PANEL_HEIGHT));
        setBackground(Color.pink);
        java.net.URL bgURL = getClass().getResource("/Container/gui/resources/Field.jpg");
        if (bgURL != null) background = new ImageIcon(bgURL).getImage();
        java.net.URL imgURL = getClass().getResource("/Container/gui/resources/dronepng.png");
        if (imgURL != null) 
        {
            droneImage = new ImageIcon(imgURL).getImage();
            droneImage = droneImage.getScaledInstance(100, 100, Image.SCALE_SMOOTH);
        }
        setBorder(javax.swing.BorderFactory.createLineBorder(Color.BLACK));

        
        new Timer(16, e -> repaint()).start();
        
    }

    @Override
    protected void paintComponent(Graphics g) {
        super.paintComponent(g);
        Graphics2D g2D = (Graphics2D) g;
        if (background != null)
            g.drawImage(background, 0, 0, getWidth(), getHeight(), this);

        // Grid
        g2D.setColor(new Color(255, 255, 255, 120));
        for (int x = 0; x < getWidth(); x += 50) g2D.drawLine(x, 0, x, getHeight());
        for (int y = 0; y < getHeight(); y += 50) g2D.drawLine(0, y, getWidth(), y);

        var fleet = simulator.getFleet();
        int n = fleet.size();
     // For communication line drawing everytime we get that from simulator 
        boolean[][] comm = simulator.getCommunicationMatrix(); // <-- must make a getter for this in simulator

        g2D.setColor(Color.MAGENTA);//for the lines
       
        for (int a = 0; a < n; a++) {//n=drones
            for (int b = a + 1; b < n; b++) {

                if (comm[a][b]) {  // only draw if 2 drones communicate wit eachother
//if boolean true ofcommunication between 2 drones, we take x and y of ech drone, scale it according to out frame 
                	//that we use for simulation then draw between that.
                    Vector3D pa = fleet.get(a).getPosition();
                    Vector3D pb = fleet.get(b).getPosition();
                    int ax = (int)(pa.x * SCALE);
                    int ay = (int)(pa.y * SCALE);
                    int bx = (int)(pb.x * SCALE);
                    int by = (int)(pb.y * SCALE);
//as line seen only on x,y we didnt draw z scaled
                    g2D.drawLine(ax, ay, bx, by);//line drawn between scaled drone poins
                }
            }
        }
        Integer[] order = new Integer[n];//basic text and cube for each drone. till end of simulation.
        for (int i = 0; i < n; i++) order[i] = i;

        java.util.Arrays.sort(order, (a, b) ->
            Double.compare(fleet.get(a).getPosition().z, fleet.get(b).getPosition().z)
        );//using lamda expressions

        for (int idx = 0; idx < n; idx++) {
            int i = order[idx];
            Drone d = fleet.get(i);
            Vector3D pos = d.getPosition();
            // Scale X/Y to panel
           int drawX = (int)(pos.x * SCALE);
            int drawY = (int)(pos.y * SCALE);
            // Scale fake Zaxis  for depth
            double scale = getScaleFromZ(pos.z);

            int scaledW = (int)(droneImage.getWidth(null) * scale);
            int scaledH = (int)(droneImage.getHeight(null) * scale);
            int finalX = drawX - scaledW / 2;
            int finalY = drawY - scaledH / 2;

           g2D.drawImage(droneImage, finalX, finalY, scaledW, scaledH, this);

            // hitbox
            int hbW = (int)((droneImage.getWidth(null) - hitboxOffsetX) * scale);
            int hbH = (int)((droneImage.getHeight(null) - hitboxOffsetY) * scale);

            int hbX = finalX + (scaledW - hbW) / 2;
            int hbY = finalY + (scaledH - hbH) / 2;

            g2D.setColor(Color.RED);
            g2D.drawRect(hbX, hbY, hbW, hbH);

            // Info text
            g2D.setColor(Color.WHITE);
            g2D.drawString("(" + (int)pos.x + ", " + (int)pos.y + ", " + String.format("%.2f", pos.z) + " Drone: "+i+")",
                           drawX - halfCube, drawY + halfCube + 15);
        }
    }

    public void moveControlledDrone(int dx, int dy, double dz) 
    {
        Drone d = simulator.getFleet().get(controlledIndex);
        Vector3D p = d.getPosition();

        simulator.setUserDroneTarget//making drone run manually (cuz of user )
        (new Vector3D
	        (//p.x current x position + desired x position
	            p.x + dx,
	            p.y + dy,
	            p.z + dz
	        )
         );
    }

    public Simulator getSimulator() { return simulator; }

    private double getScaleFromZ(double z) {double minScale = 0.6;double maxScale = 2.0;double depth = 50.0; // envDepth/fake
        return minScale + (z / depth) * (maxScale - minScale);
    }
}
