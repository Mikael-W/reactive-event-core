package reactive.event.core.domain.model;

public class ZoneState {

    private final String zoneId;
    private int consecutiveHighTemp;
    private boolean locked;
    private HealthStatus healthStatus;

    public ZoneState(String zoneId) {
        this.zoneId = zoneId;
        this.consecutiveHighTemp = 0;
        this.locked = false;
        this.healthStatus = HealthStatus.HEALTHY;
    }

    public void incrementConsecutiveHighTemp() {
        consecutiveHighTemp++;
        if (!locked) {
            healthStatus = consecutiveHighTemp >= 3 ? HealthStatus.CRITICAL : HealthStatus.WARNING;
        }
    }

    public void resetConsecutiveHighTemp() {
        consecutiveHighTemp = 0;
        if (!locked) {
            healthStatus = HealthStatus.HEALTHY;
        }
    }

    public void lock() {
        locked = true;
        healthStatus = HealthStatus.CRITICAL;
    }

    public String getZoneId() {
        return zoneId;
    }

    public int getConsecutiveHighTemp() {
        return consecutiveHighTemp;
    }

    public boolean isLocked() {
        return locked;
    }

    public HealthStatus getHealthStatus() {
        return healthStatus;
    }
}
