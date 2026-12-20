package Container.gui;

import javax.swing.JFrame;
import java.awt.BorderLayout;
import java.awt.EventQueue;
import java.io.IOException;

import Container.model.Simulator;

public class MainWindow extends JFrame {

    private Simulator simulator;
    private SimulationPanel simPanel;

    public MainWindow() {

        // Create simulator safely
        try {
            simulator = new Simulator("drone_input.txt");
        } catch (IOException e) {
            javax.swing.JOptionPane.showMessageDialog(null, e.getMessage(),
                    "Input file problem", javax.swing.JOptionPane.ERROR_MESSAGE);
            System.out.println("Could not load config file. Using defaults.");
            try {
                simulator = new Simulator(); // fallback
            } catch (IOException ex) {
                ex.printStackTrace();
                return;
            }
        }

        simPanel = new SimulationPanel(simulator);
        setTitle("Drone Simulator");
        setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
        setLayout(new BorderLayout());
        add(simPanel, BorderLayout.CENTER);

        pack();
        setLocationRelativeTo(null);

        //run simulator in background thread (so no system pause/ and we can see simulation in normal time, not CPU time) =====
        new Thread(() -> simulator.run()).start();
    }
//eh- useless main but keeping it here anyways
    public static void main(String[] args) {
        EventQueue.invokeLater(() -> {
            MainWindow window = new MainWindow();
            window.setVisible(true);
        });
    }
}