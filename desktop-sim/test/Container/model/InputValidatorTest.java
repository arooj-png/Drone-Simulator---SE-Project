package Container.model;

import static org.junit.Assert.*;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.util.List;
import org.junit.Test;

public class InputValidatorTest {
    private static String tmp(String content) throws IOException {
        File f = File.createTempFile("sim", ".txt");
        f.deleteOnExit();
        Files.writeString(f.toPath(), content);
        return f.getAbsolutePath();
    }

    @Test public void validConfigHasNoErrors() throws IOException {
        assertTrue(InputValidator.validateConfig(tmp("dt=0.005\ntotalTime=100.0\nnumberOfDrones=5\npacketLoss=0.05\n")).isEmpty());
    }
    @Test public void missingFileIsReported() {
        List<String> e = InputValidator.validateConfig("does_not_exist.txt");
        assertEquals(1, e.size()); assertTrue(e.get(0).contains("not found"));
    }
    @Test public void emptyFileIsReported() throws IOException {
        assertTrue(InputValidator.validateConfig(tmp("")).get(0).contains("empty"));
    }
    @Test public void nonNumericValueIsReported() throws IOException {
        List<String> e = InputValidator.validateConfig(tmp("dt=abc\n"));
        assertTrue(e.get(0).contains("'dt' is not a number"));
    }
    @Test public void packetLossOutOfRangeIsReported() throws IOException {
        assertFalse(InputValidator.validateConfig(tmp("packetLoss=1.5\n")).isEmpty());
    }
    @Test public void validPositionsAccepted() throws IOException {
        assertTrue(InputValidator.validatePositions(tmp("drone0=5.0,5.0,5.0\ndrone1=10,5,5\n"), 50, 50, 50).isEmpty());
    }
    @Test public void wrongCoordinateCountIsReported() throws IOException {
        assertFalse(InputValidator.validatePositions(tmp("drone0=5.0,5.0\n"), 50, 50, 50).isEmpty());
    }
    @Test public void nonNumericCoordinateIsReported() throws IOException {
        assertFalse(InputValidator.validatePositions(tmp("drone0=5.0,x,5.0\n"), 50, 50, 50).isEmpty());
    }
    @Test public void outOfBoundsCoordinateIsReported() throws IOException {
        assertFalse(InputValidator.validatePositions(tmp("drone0=99,5,5\n"), 50, 50, 50).isEmpty());
    }
    @Test public void shippedBaselineFilesStillValid() {
        assertTrue(InputValidator.validateConfig("drone_input.txt").isEmpty());
        assertTrue(InputValidator.validatePositions("drone_initial_positions.txt", 50, 50, 50).isEmpty());
    }
}
