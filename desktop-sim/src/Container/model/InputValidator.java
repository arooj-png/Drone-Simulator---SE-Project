package Container.model;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Properties;

/**
 * PB001 - validates drone_input.txt and drone_initial_positions.txt and returns
 * readable messages instead of letting NumberFormatException escape.
 * Pure model code: no Swing imports (PB002 / MVC).
 */
public final class InputValidator {

    private InputValidator() { }

    private static final String[] NUMERIC_KEYS = {
        "dt", "totalTime", "envWidth", "envHeight", "envDepth", "commRange",
        "packetLoss", "mass", "kpPos", "kdPos", "kpOrient", "kdOrient"
    };

    /** @return list of problems; empty list means the file is valid. */
    public static List<String> validateConfig(String path) {
        List<String> errors = new ArrayList<>();
        Properties p = load(path, errors);
        if (p == null) return errors;

        for (String key : NUMERIC_KEYS) {
            String v = p.getProperty(key);
            if (v == null) continue; // optional: Simulator has defaults
            Double d = parse(v);
            if (d == null) {
                errors.add(path + ": '" + key + "' is not a number (" + v + ")");
            } else if (!key.equals("packetLoss") && d < 0) {
                errors.add(path + ": '" + key + "' must not be negative (" + v + ")");
            }
        }
        checkPositive(p, "dt", path, errors);
        checkPositive(p, "totalTime", path, errors);
        String loss = p.getProperty("packetLoss");
        if (loss != null && parse(loss) != null && (parse(loss) < 0 || parse(loss) > 1)) {
            errors.add(path + ": 'packetLoss' must be between 0 and 1 (" + loss + ")");
        }
        String n = p.getProperty("numberOfDrones");
        if (n != null) {
            try {
                if (Integer.parseInt(n.trim()) < 1) errors.add(path + ": 'numberOfDrones' must be at least 1 (" + n + ")");
            } catch (NumberFormatException e) {
                errors.add(path + ": 'numberOfDrones' is not a whole number (" + n + ")");
            }
        }
        return errors;
    }

    /** Validates droneN=x,y,z lines against the environment bounds. */
    public static List<String> validatePositions(String path, double w, double h, double d) {
        List<String> errors = new ArrayList<>();
        Properties p = load(path, errors);
        if (p == null) return errors;
        for (String key : p.stringPropertyNames()) {
            String[] parts = p.getProperty(key).split(",");
            if (parts.length != 3) {
                errors.add(path + ": '" + key + "' needs exactly 3 coordinates x,y,z (" + p.getProperty(key) + ")");
                continue;
            }
            double[] c = new double[3];
            boolean ok = true;
            for (int i = 0; i < 3; i++) {
                Double v = parse(parts[i]);
                if (v == null) { errors.add(path + ": '" + key + "' has a non-numeric coordinate (" + parts[i].trim() + ")"); ok = false; }
                else c[i] = v;
            }
            if (ok && (c[0] < 0 || c[0] > w || c[1] < 0 || c[1] > h || c[2] < 0 || c[2] > d)) {
                errors.add(path + ": '" + key + "' is outside the " + w + "x" + h + "x" + d + " environment");
            }
        }
        return errors;
    }

    private static void checkPositive(Properties p, String key, String path, List<String> errors) {
        String v = p.getProperty(key);
        Double d = v == null ? null : parse(v);
        if (d != null && d <= 0) errors.add(path + ": '" + key + "' must be greater than 0 (" + v + ")");
    }

    private static Properties load(String path, List<String> errors) {
        File f = new File(path);
        if (!f.exists()) { errors.add(path + ": file not found"); return null; }
        if (f.length() == 0) { errors.add(path + ": file is empty"); return null; }
        Properties p = new Properties();
        try (FileInputStream in = new FileInputStream(f)) {
            p.load(in);
        } catch (IOException | IllegalArgumentException e) {
            errors.add(path + ": cannot be read (" + e.getMessage() + ")");
            return null;
        }
        return p;
    }

    private static Double parse(String s) {
        try {
            double d = Double.parseDouble(s.trim());
            return (Double.isNaN(d) || Double.isInfinite(d)) ? null : d;
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
