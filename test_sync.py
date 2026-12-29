from sync import parse

def test_feed():
    sample = """<rss><channel>
    <item><title>Purgatorio: Canto 1 - A new journey</title><pubDate>Tue, 01 Jan 2030 00:00:00 GMT</pubDate><enclosure url="https://audio2.redcircle.com/b"/></item>
    <item><title>Inferno: Canto 1 - First</title><pubDate>Mon, 28 Dec 2026 12:45:18 GMT</pubDate><enclosure url="https://audio2.redcircle.com/a"/></item>
    <item><title>Bonus &amp; interviews</title><pubDate>Wed, 02 Jan 2030 00:00:00 GMT</pubDate><enclosure url="https://audio2.redcircle.com/c"/></item>
    </channel></rss>"""
    result = parse(sample.encode())
    assert [x["n"] for x in result[:2]] == [1, "purgatorio-1"]
    assert result[-1]["title"] == "Bonus & interviews"
    assert result[-1]["n"].startswith("episode-")

test_feed()
