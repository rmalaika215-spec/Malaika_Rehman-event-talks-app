import requests
from bs4 import BeautifulSoup

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def parse_xml_feed(xml_content):
    soup = BeautifulSoup(xml_content, 'xml')
    entries = []
    
    feed_entries = soup.find_all('entry')
    print(f"Found {len(feed_entries)} entries in the feed.")
    
    for entry in feed_entries[:3]: # Let's print the first 3
        title = entry.find('title').text.strip() if entry.find('title') else 'Unknown Date'
        updated = entry.find('updated').text.strip() if entry.find('updated') else ''
        
        link_elem = entry.find('link', rel='alternate') or entry.find('link')
        link = link_elem.get('href', '').strip() if link_elem else ''
        
        content_elem = entry.find('content')
        content_html = content_elem.text if content_elem else ''
        
        content_soup = BeautifulSoup(content_html, 'html.parser')
        
        items = []
        current_type = "General"
        current_html = []
        
        for child in content_soup.children:
            if child.name == 'h3':
                if current_html:
                    items.append({
                        'type': current_type,
                        'content': ''.join(str(c) for c in current_html).strip()
                    })
                    current_html = []
                current_type = child.text.strip()
            elif child.name:
                current_html.append(child)
                
        if current_html or (not items and content_html.strip()):
            items.append({
                'type': current_type,
                'content': ''.join(str(c) for c in current_html).strip() if current_html else content_html.strip()
            })
            
        print(f"\n--- Entry: {title} ({updated}) ---")
        print(f"Link: {link}")
        for idx, item in enumerate(items):
            print(f"  Item {idx+1} [Type: {item['type']}]:")
            print(f"    Content preview: {item['content'][:150]}...")
            
        entries.append({
            'date': title,
            'updated': updated,
            'link': link,
            'items': items
        })
        
    return entries

if __name__ == '__main__':
    print("Fetching release notes XML feed...")
    try:
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
        response = requests.get(FEED_URL, headers=headers, timeout=15)
        response.raise_for_status()
        parse_xml_feed(response.text)
        print("\nParsing verification completed successfully!")
    except Exception as e:
        print(f"Error: {e}")
