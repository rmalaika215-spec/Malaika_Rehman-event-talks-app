import os
import time
import requests
from flask import Flask, jsonify, render_template
from bs4 import BeautifulSoup

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
CACHE_DURATION = 600  # 10 minutes cache
cache = {
    "data": None,
    "last_fetched": 0
}

def parse_xml_feed(xml_content):
    # Parse the XML
    soup = BeautifulSoup(xml_content, 'xml')
    entries = []
    
    feed_entries = soup.find_all('entry')
    for entry in feed_entries:
        title = entry.find('title').text.strip() if entry.find('title') else 'Unknown Date'
        updated = entry.find('updated').text.strip() if entry.find('updated') else ''
        
        # Link alternate
        link_elem = entry.find('link', rel='alternate') or entry.find('link')
        link = link_elem.get('href', '').strip() if link_elem else ''
        
        content_elem = entry.find('content')
        content_html = content_elem.text if content_elem else ''
        
        # Parse the content HTML to split it into h3 sections
        content_soup = BeautifulSoup(content_html, 'html.parser')
        
        items = []
        current_type = "General"
        current_html = []
        
        for child in content_soup.children:
            if child.name == 'h3':
                # Save previous section if it has content
                if current_html:
                    items.append({
                        'type': current_type,
                        'content': ''.join(str(c) for c in current_html).strip()
                    })
                    current_html = []
                current_type = child.text.strip()
            elif child.name:
                current_html.append(child)
                
        # Append the last section
        if current_html or (not items and content_html.strip()):
            items.append({
                'type': current_type,
                'content': ''.join(str(c) for c in current_html).strip() if current_html else content_html.strip()
            })
            
        entries.append({
            'date': title,
            'updated': updated,
            'link': link,
            'items': items
        })
        
    return entries

def get_releases():
    now = time.time()
    # Check if cache is valid
    if cache["data"] and (now - cache["last_fetched"] < CACHE_DURATION):
        return cache["data"], "cache"
        
    try:
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
        response = requests.get(FEED_URL, headers=headers, timeout=15)
        response.raise_for_status()
        
        # Parse content
        releases = parse_xml_feed(response.text)
        
        # Update cache
        cache["data"] = releases
        cache["last_fetched"] = now
        return releases, "live"
    except Exception as e:
        app.logger.error(f"Error fetching release notes: {e}")
        # If fetch fails but we have cached data, return cached data
        if cache["data"]:
            return cache["data"], "expired_cache_fallback"
        raise e

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def api_releases():
    try:
        releases, source = get_releases()
        return jsonify({
            'success': True,
            'source': source,
            'last_updated': cache["last_fetched"],
            'releases': releases
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
