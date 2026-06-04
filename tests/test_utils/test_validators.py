"""Tests for validation utilities."""

from hotspot_app.utils.validators import validate_tz_phone, validate_mac_address


class TestValidateTzPhone:
    def test_valid(self):
        assert validate_tz_phone("+255712345678") is True

    def test_valid_other_prefix(self):
        assert validate_tz_phone("+255622345678") is True

    def test_missing_plus(self):
        assert validate_tz_phone("255712345678") is False

    def test_wrong_country_code(self):
        assert validate_tz_phone("+254712345678") is False

    def test_too_short(self):
        assert validate_tz_phone("+25571234") is False

    def test_too_long(self):
        assert validate_tz_phone("+2557123456789") is False

    def test_with_spaces(self):
        assert validate_tz_phone("+255 712 345 678") is False

    def test_empty(self):
        assert validate_tz_phone("") is False


class TestValidateMacAddress:
    def test_valid_colon(self):
        assert validate_mac_address("AA:BB:CC:DD:EE:FF") is True

    def test_valid_dash(self):
        assert validate_mac_address("AA-BB-CC-DD-EE-FF") is True

    def test_lowercase(self):
        assert validate_mac_address("aa:bb:cc:dd:ee:ff") is True

    def test_mixed_case(self):
        assert validate_mac_address("Aa:Bb:Cc:Dd:Ee:Ff") is True

    def test_mixed_separators_rejected(self):
        assert validate_mac_address("AA:BB-CC:DD-EE:FF") is False

    def test_too_short(self):
        assert validate_mac_address("AA:BB:CC:DD:EE") is False

    def test_no_separator(self):
        assert validate_mac_address("AABBCCDDEEFF") is False

    def test_empty(self):
        assert validate_mac_address("") is False
