"""Tests for currency utilities."""

import pytest

from hotspot_app.utils.currency import format_tzs, parse_tzs


class TestFormatTzs:
    def test_basic(self):
        assert format_tzs(5000) == "TZS 5,000"

    def test_zero(self):
        assert format_tzs(0) == "TZS 0"

    def test_large(self):
        assert format_tzs(1_500_000) == "TZS 1,500,000"

    def test_negative(self):
        assert format_tzs(-2000) == "-TZS 2,000"


class TestParseTzs:
    def test_with_prefix(self):
        assert parse_tzs("TZS 5,000") == 5000

    def test_plain_number(self):
        assert parse_tzs("5000") == 5000

    def test_with_commas(self):
        assert parse_tzs("1,500,000") == 1500000

    def test_empty_raises(self):
        with pytest.raises(ValueError, match="Cannot parse"):
            parse_tzs("")

    def test_no_digits_raises(self):
        with pytest.raises(ValueError, match="Cannot parse"):
            parse_tzs("TZS")

    def test_negative(self):
        assert parse_tzs("-5000") == -5000
