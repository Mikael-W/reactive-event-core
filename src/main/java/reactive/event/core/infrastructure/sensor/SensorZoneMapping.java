package reactive.event.core.infrastructure.sensor;

import org.springframework.stereotype.Component;

import java.util.Map;

@Component
public class SensorZoneMapping {

    private static final String DEFAULT_ZONE = "zone-default";

    private final Map<String, String> mapping = Map.of(
            "sensor-001", "zone-A",
            "sensor-002", "zone-A",
            "sensor-003", "zone-B",
            "sensor-004", "zone-B",
            "sensor-005", "zone-C"
    );

    public String getZoneId(String sensorId) {
        return mapping.getOrDefault(sensorId, DEFAULT_ZONE);
    }
}
