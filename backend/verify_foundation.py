import sys
import os

# Add app directory to Python path
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))

from app.models.schemas import StadiumState
from app.services.normalizer import NormalizerService

def run_tests():
    print("Executing StadiumSense backend foundation validation...")

    # Test 1: Fetch Default State
    default_state = NormalizerService.get_default_state()
    assert isinstance(default_state, StadiumState), "Default state is not a StadiumState instance"
    assert len(default_state.gates) == 4, "Expected 4 gates by default"
    assert len(default_state.zones) == 4, "Expected 4 zones by default"
    assert default_state.match_context.current_score == "0 - 0", "Expected default score 0 - 0"
    print("✅ Test 1: Default state load successful")

    # Test 2: Parse Multi-Section CSV
    multi_csv = NormalizerService.generate_csv_template("all")
    parsed_state = NormalizerService.normalize_csv(multi_csv)
    assert isinstance(parsed_state, StadiumState), "Multi-section parsed state is not a StadiumState instance"
    assert len(parsed_state.gates) == 2, "Expected 2 gates in parsed multi-section CSV"
    assert parsed_state.gates[0].id == "Gate_A", "Expected first gate ID Gate_A"
    assert parsed_state.gates[0].capacity_percent == 85.0, "Expected Gate_A capacity 85.0"
    assert parsed_state.zones[0].crowd_density_percent == 88.0, "Expected Zone_North density 88.0"
    assert len(parsed_state.incidents) == 1, "Expected 1 incident in parsed CSV"
    assert parsed_state.incidents[0].type == "medical", "Expected incident type 'medical'"
    print("✅ Test 2: Multi-section CSV parse successful")

    # Test 3: Parse Single Table CSV (Gates)
    gates_csv = NormalizerService.generate_csv_template("gates")
    parsed_gates_state = NormalizerService.normalize_csv(gates_csv)
    assert len(parsed_gates_state.gates) == 2, "Expected 2 gates in parsed gates CSV"
    assert parsed_gates_state.gates[0].queue_length == 120, "Expected first queue length 120"
    # Verify defaults are merged
    assert len(parsed_gates_state.zones) == 4, "Expected default zones to be merged"
    print("✅ Test 3: Single-table CSV auto-detection parse successful")

    # Test 4: Parse Single Table CSV (Zones)
    zones_csv = NormalizerService.generate_csv_template("zones")
    parsed_zones_state = NormalizerService.normalize_csv(zones_csv)
    assert len(parsed_zones_state.zones) == 2, "Expected 2 zones in parsed zones CSV"
    assert parsed_zones_state.zones[0].waste_fill_percent == 95.0, "Expected first waste fill percent 95.0"
    print("✅ Test 4: Single-table Zones CSV auto-detection parse successful")

    # Test 5: Parse Single Table CSV (Incidents)
    incidents_csv = NormalizerService.generate_csv_template("incidents")
    parsed_incidents_state = NormalizerService.normalize_csv(incidents_csv)
    assert len(parsed_incidents_state.incidents) == 1, "Expected 1 incident in parsed incidents CSV"
    print("✅ Test 5: Single-table Incidents CSV auto-detection parse successful")

    print("\n🎉 ALL FOUNDATION TESTS PASSED SUCCESSFULLY! Phase 1A is correct and robust.")

if __name__ == "__main__":
    run_tests()
