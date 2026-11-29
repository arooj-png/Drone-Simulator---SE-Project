package Container.gui;

import javax.swing.JFrame;
import javax.swing.JPanel;
import javax.swing.JLabel;
import javax.swing.JButton;
import javax.swing.JToggleButton;
import java.awt.Color;
import java.awt.GridLayout;
import java.awt.event.ActionListener;
import java.awt.event.ActionEvent;
import java.awt.event.MouseAdapter;
import java.awt.event.MouseEvent;
import javax.swing.Timer;
///THIS WAS FOR WHEN LIVE INPUT WAS TAKEN FROM USER TO CONTROL DRONE.
///AS THAT WAS DISCARDED< THIS CLASS IS JUST...there..existing...like us.
public class SimulationWindow extends JFrame {

    private static final long serialVersionUID = 1L;
    private SimulationPanel simPanel;

    // ===== Continuous movement timer =====
    private Timer holdTimer;
    private int holdDX = 0;
    private int holdDY = 0;
    private double holdDZ = 0.0;

    public SimulationWindow(SimulationPanel simPanel) {
        this.simPanel = simPanel;

        // Timer for continuous movement
        holdTimer = new Timer(30, e -> simPanel.moveControlledDrone(holdDX, holdDY, holdDZ));

        setTitle("Drone Controller");
        setSize(260, 233);
        setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
        getContentPane().setLayout(new GridLayout(0, 3, 0, 0));

        // ===== Forward (Z+) =====
        JButton btnForward = new JButton("Forward");
        btnForward.setForeground(Color.WHITE);
        btnForward.setBackground(new Color(128, 64, 64));
        btnForward.addActionListener(e -> simPanel.moveControlledDrone(0, 0, 0.5));
        btnForward.addMouseListener(new MouseAdapter() {
            public void mousePressed(MouseEvent e) { holdDX = 0; holdDY = 0; holdDZ = 0.5; holdTimer.start(); }
            public void mouseReleased(MouseEvent e) { holdTimer.stop(); }
        });

        JLabel label = new JLabel("");
        getContentPane().add(label);

        // ===== Up (Y-) =====
        JButton btnUp = new JButton("Up");
        btnUp.setBackground(new Color(255, 204, 51));
        btnUp.addActionListener(e -> simPanel.moveControlledDrone(0, -1, 0));
        btnUp.addMouseListener(new MouseAdapter() {
            public void mousePressed(MouseEvent e) { holdDX = 0; holdDY = -1; holdDZ = 0; holdTimer.start(); }
            public void mouseReleased(MouseEvent e) { holdTimer.stop(); }
        });
        getContentPane().add(btnUp);

        JLabel label2 = new JLabel("");
        getContentPane().add(label2);

        // ===== Left (X-) =====
        JButton btnLeft = new JButton("Left");
        btnLeft.setBackground(new Color(255, 204, 0));
        btnLeft.addActionListener(e -> simPanel.moveControlledDrone(-1, 0, 0));
        btnLeft.addMouseListener(new MouseAdapter() {
            public void mousePressed(MouseEvent e) { holdDX = -1; holdDY = 0; holdDZ = 0; holdTimer.start(); }
            public void mouseReleased(MouseEvent e) { holdTimer.stop(); }
        });
        getContentPane().add(btnLeft);

        // Add forward button
        getContentPane().add(btnForward);

        // ===== Right (X+) =====
        JButton btnRight = new JButton("Right");
        btnRight.setBackground(new Color(255, 204, 51));
        btnRight.addActionListener(e -> simPanel.moveControlledDrone(1, 0, 0));
        btnRight.addMouseListener(new MouseAdapter() {
            public void mousePressed(MouseEvent e) { holdDX = 1; holdDY = 0; holdDZ = 0; holdTimer.start(); }
            public void mouseReleased(MouseEvent e) { holdTimer.stop(); }
        });
        getContentPane().add(btnRight);

        // ===== Back (Z-) =====
        JButton btnBack = new JButton("Back");
        btnBack.setBackground(new Color(102, 255, 153));
        btnBack.addActionListener(e -> simPanel.moveControlledDrone(0, 0, -0.5));
        btnBack.addMouseListener(new MouseAdapter() {
            public void mousePressed(MouseEvent e) { holdDX = 0; holdDY = 0; holdDZ = -0.5; holdTimer.start(); }
            public void mouseReleased(MouseEvent e) { holdTimer.stop(); }
        });
        getContentPane().add(btnBack);

        // ===== Down (Y+) =====
        JButton btnDown = new JButton("Down");
        btnDown.setBackground(new Color(255, 204, 51));
        btnDown.addActionListener(e -> simPanel.moveControlledDrone(0, 1, 0));
        btnDown.addMouseListener(new MouseAdapter() {
            public void mousePressed(MouseEvent e) { holdDX = 0; holdDY = 1; holdDZ = 0; holdTimer.start(); }
            public void mouseReleased(MouseEvent e) { holdTimer.stop(); }
        });
        getContentPane().add(btnDown);
    }
}