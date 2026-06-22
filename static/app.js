// State Management
let appState = {
    releases: [],
    activeFilter: 'all',
    searchQuery: '',
    sortOrder: 'newest', // 'newest' or 'oldest'
    viewMode: 'timeline' // 'timeline' or 'grid'
};

// DOM Elements
const timelineLoader = document.getElementById('timeline-loader');
const timelineContainer = document.getElementById('release-notes-timeline');
const emptyState = document.getElementById('empty-state');
const searchInput = document.getElementById('search-input');
const searchClearBtn = document.getElementById('search-clear-btn');
const refreshBtn = document.getElementById('refresh-btn');
const refreshIcon = document.getElementById('refresh-icon');
const exportCsvBtn = document.getElementById('export-csv-btn');
const filterPillsContainer = document.getElementById('filter-pills-container');
const sortOrderBtn = document.getElementById('sort-order-btn');
const sortIcon = document.getElementById('sort-icon');
const sortText = document.getElementById('sort-text');
const viewModeBtn = document.getElementById('view-mode-btn');
const viewModeIcon = document.getElementById('view-mode-icon');
const viewModeText = document.getElementById('view-mode-text');
const valTotalDays = document.getElementById('val-total-days');
const valTotalUpdates = document.getElementById('val-total-updates');
const categoryBreakdownList = document.getElementById('category-breakdown-list');
const dataStatusText = document.getElementById('data-status-text');
const statusDot = document.getElementById('status-dot');
const backToTopBtn = document.getElementById('back-to-top');
const toastContainer = document.getElementById('toast-container');
const resetFiltersBtn = document.getElementById('reset-filters-btn');

// Fetch release notes on page load
document.addEventListener('DOMContentLoaded', () => {
    fetchReleaseNotes();
    setupEventListeners();
});

// Setup Event Listeners
function setupEventListeners() {
    // Search input handler
    searchInput.addEventListener('input', (e) => {
        appState.searchQuery = e.target.value.trim().toLowerCase();
        searchClearBtn.style.display = appState.searchQuery.length > 0 ? 'block' : 'none';
        renderTimeline();
    });

    // Clear search
    searchClearBtn.addEventListener('click', () => {
        searchInput.value = '';
        appState.searchQuery = '';
        searchClearBtn.style.display = 'none';
        searchInput.focus();
        renderTimeline();
    });

    // Search Suggestions tags click handler
    document.querySelectorAll('.suggestion-tag').forEach(tag => {
        tag.addEventListener('click', () => {
            const query = tag.getAttribute('data-query');
            searchInput.value = query;
            appState.searchQuery = query.toLowerCase();
            searchClearBtn.style.display = 'block';
            renderTimeline();
        });
    });

    // Filter pills click handler
    filterPillsContainer.addEventListener('click', (e) => {
        const pill = e.target.closest('.filter-pill');
        if (!pill) return;

        // Update active class on pills
        document.querySelectorAll('.filter-pill').forEach(btn => btn.classList.remove('active'));
        pill.classList.add('active');

        // Update state and re-render
        appState.activeFilter = pill.dataset.type;
        updateSidebarActiveRow(appState.activeFilter);
        renderTimeline();
    });

    // View Mode toggler (Timeline vs Grid)
    viewModeBtn.addEventListener('click', () => {
        appState.viewMode = appState.viewMode === 'timeline' ? 'grid' : 'timeline';
        
        if (appState.viewMode === 'timeline') {
            viewModeIcon.className = 'fa-solid fa-table-cells-large';
            viewModeText.textContent = 'Grid View';
            timelineContainer.classList.remove('grid-mode');
        } else {
            viewModeIcon.className = 'fa-solid fa-timeline';
            viewModeText.textContent = 'Timeline';
            timelineContainer.classList.add('grid-mode');
        }
        
        renderTimeline();
        showToast(`Switched to ${appState.viewMode} view`, 'info');
    });

    // Sort order toggler
    sortOrderBtn.addEventListener('click', () => {
        appState.sortOrder = appState.sortOrder === 'newest' ? 'oldest' : 'newest';
        
        if (appState.sortOrder === 'newest') {
            sortIcon.className = 'fa-solid fa-arrow-down-wide-short';
            sortText.textContent = 'Newest First';
        } else {
            sortIcon.className = 'fa-solid fa-arrow-up-wide-short';
            sortText.textContent = 'Oldest First';
        }
        
        renderTimeline();
        showToast('Sorting order updated', 'info');
    });

    // Refresh button click handler
    refreshBtn.addEventListener('click', () => {
        fetchReleaseNotes(true);
    });

    // Export CSV button click handler
    if (exportCsvBtn) {
        exportCsvBtn.addEventListener('click', exportToCSV);
    }

    // Reset filters button in empty state
    resetFiltersBtn.addEventListener('click', resetFilters);

    // Scroll window handler for Back to Top button
    window.addEventListener('scroll', () => {
        if (window.scrollY > 300) {
            backToTopBtn.classList.add('visible');
        } else {
            backToTopBtn.classList.remove('visible');
        }
    });

    // Back to top click handler
    backToTopBtn.addEventListener('click', () => {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });
}

// Reset all filters to default
function resetFilters() {
    searchInput.value = '';
    appState.searchQuery = '';
    searchClearBtn.style.display = 'none';

    document.querySelectorAll('.filter-pill').forEach(btn => btn.classList.remove('active'));
    document.getElementById('pill-all').classList.add('active');
    appState.activeFilter = 'all';

    updateSidebarActiveRow('all');
    renderTimeline();
    showToast('Filters cleared', 'info');
}

// Update the active state of rows in the sidebar category breakdown
function updateSidebarActiveRow(category) {
    document.querySelectorAll('.breakdown-row').forEach(row => {
        if (row.dataset.type === category) {
            row.classList.add('active');
        } else {
            row.classList.remove('active');
        }
    });
}

// Fetch data from Flask API
async function fetchReleaseNotes(forceRefresh = false) {
    setLoadingState(true);
    
    let url = '/api/releases';
    if (forceRefresh) {
        // Append a cache buster query parameter
        url += `?t=${new Date().getTime()}`;
        showToast('Fetching latest BigQuery release notes...', 'info');
    }

    try {
        const response = await fetch(url);
        const data = await response.json();

        if (data.success) {
            appState.releases = data.releases;
            
            // Set stats and render
            updateStats(data);
            renderTimeline();
            
            // Update connection state indicator
            statusDot.className = 'pulse-dot status-ok';
            let sourceLabel = data.source === 'cache' ? 'Cached' : 'Live';
            if (data.source === 'expired_cache_fallback') sourceLabel = 'Offline Cache';
            dataStatusText.textContent = `Connected (${sourceLabel})`;
            
            if (forceRefresh) {
                showToast('Release notes successfully updated!', 'success');
            }
        } else {
            throw new Error(data.error || 'Failed to fetch release notes.');
        }
    } catch (error) {
        console.error('Error fetching release notes:', error);
        statusDot.className = 'pulse-dot status-error';
        dataStatusText.textContent = 'Disconnected';
        showToast(`Error: ${error.message}. Loaded in offline mode.`, 'error');
        
        // Show empty state if we have no data at all
        if (appState.releases.length === 0) {
            timelineContainer.style.display = 'none';
            emptyState.style.display = 'block';
        }
    } finally {
        setLoadingState(false);
    }
}

// Show/Hide loader state
function setLoadingState(isLoading) {
    if (isLoading) {
        timelineLoader.style.display = 'flex';
        timelineContainer.style.display = 'none';
        emptyState.style.display = 'none';
        refreshIcon.classList.add('spinning');
        refreshBtn.disabled = true;
    } else {
        timelineLoader.style.display = 'none';
        refreshIcon.classList.remove('spinning');
        refreshBtn.disabled = false;
    }
}

// Calculate feed statistics and update sidebar counters
function updateStats(data) {
    const releases = data.releases;
    valTotalDays.textContent = releases.length;

    let totalUpdates = 0;
    const categoryCounts = {
        'Feature': 0,
        'Announcement': 0,
        'Issue': 0,
        'Deprecated': 0,
        'General': 0
    };

    releases.forEach(release => {
        release.items.forEach(item => {
            totalUpdates++;
            let type = item.type;
            if (categoryCounts[type] !== undefined) {
                categoryCounts[type]++;
            } else {
                categoryCounts['General']++;
            }
        });
    });

    valTotalUpdates.textContent = totalUpdates;

    // Render category list in sidebar
    categoryBreakdownList.innerHTML = '';
    
    // Add "All" row
    const allRow = createCategoryRow('all', 'All Types', totalUpdates, 'var(--accent-primary)');
    categoryBreakdownList.appendChild(allRow);

    // Add specific categories
    const categoriesConfig = [
        { type: 'Feature', label: 'Features', color: 'var(--badge-feature-bg)' },
        { type: 'Announcement', label: 'Announcements', color: 'var(--badge-announcement-bg)' },
        { type: 'Issue', label: 'Issues', color: 'var(--badge-issue-bg)' },
        { type: 'Deprecated', label: 'Deprecated', color: 'var(--badge-deprecated-bg)' },
        { type: 'General', label: 'Other', color: 'var(--badge-general-bg)' }
    ];

    categoriesConfig.forEach(config => {
        const count = categoryCounts[config.type];
        const row = createCategoryRow(config.type, config.label, count, config.color);
        categoryBreakdownList.appendChild(row);
    });

    // Set active row state in sidebar
    updateSidebarActiveRow(appState.activeFilter);
}

// Create sidebar breakdown row element
function createCategoryRow(type, label, count, color) {
    const row = document.createElement('div');
    row.className = 'breakdown-row';
    row.dataset.type = type;
    if (appState.activeFilter === type) row.classList.add('active');

    row.innerHTML = `
        <div class="breakdown-label">
            <span class="breakdown-dot" style="background-color: ${color}"></span>
            <span>${label}</span>
        </div>
        <span class="breakdown-count">${count}</span>
    `;

    row.addEventListener('click', () => {
        appState.activeFilter = type;
        
        // Update filter pills active class
        document.querySelectorAll('.filter-pill').forEach(btn => {
            if (btn.dataset.type === type) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        updateSidebarActiveRow(type);
        renderTimeline();
    });

    return row;
}

// Safely highlight HTML content matching the search query without breaking tags
function highlightHTMLContent(htmlString, query) {
    if (!query || query.trim() === "") return htmlString;
    
    try {
        const parser = new DOMParser();
        const doc = parser.parseFromString(`<div>${htmlString}</div>`, "text/html");
        const container = doc.body.firstChild;
        
        const escapedQuery = query.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
        const regex = new RegExp(`(${escapedQuery})`, 'gi');
        
        highlightNode(container, regex);
        return container.innerHTML;
    } catch (e) {
        console.error("Highlighting error:", e);
        return htmlString; // Fallback to raw html in case of errors
    }
}

// Helper to walk DOM nodes recursively
function highlightNode(node, regex) {
    if (node.nodeType === Node.TEXT_NODE) {
        const text = node.nodeValue;
        if (regex.test(text)) {
            const span = document.createElement("span");
            // Highlight text using mark tags
            span.innerHTML = text.replace(regex, '<mark class="search-highlight">$1</mark>');
            node.parentNode.replaceChild(span, node);
        }
    } else if (node.nodeType === Node.ELEMENT_NODE) {
        // Highlight inside element children, but skip tags that might conflict
        if (node.tagName !== 'MARK' && node.tagName !== 'SCRIPT' && node.tagName !== 'STYLE') {
            const children = Array.from(node.childNodes);
            for (let child of children) {
                highlightNode(child, regex);
            }
        }
    }
}

// Format the timestamp to a friendly format
function formatTimestamp(isoString) {
    if (!isoString) return '';
    try {
        const date = new Date(isoString);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
        return '';
    }
}

// Copy URL to clipboard
function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        showToast('Link copied to clipboard!', 'success');
    }).catch(err => {
        showToast('Failed to copy link', 'error');
    });
}

// Render the timeline nodes dynamically
function renderTimeline() {
    const q = appState.searchQuery;
    const filter = appState.activeFilter;

    // Filter and process releases
    let processedReleases = [];

    appState.releases.forEach(release => {
        // Filter items within this date
        const matchingItems = release.items.filter(item => {
            // Category check
            const matchesCategory = (filter === 'all' || item.type === filter);
            if (!matchesCategory) return false;

            // Search query check
            if (q) {
                const matchesSearch = 
                    release.date.toLowerCase().includes(q) ||
                    item.type.toLowerCase().includes(q) ||
                    item.content.toLowerCase().includes(q);
                return matchesSearch;
            }

            return true;
        });

        if (matchingItems.length > 0) {
            processedReleases.push({
                ...release,
                items: matchingItems
            });
        }
    });

    // Check if timeline is empty
    if (processedReleases.length === 0) {
        timelineContainer.style.display = 'none';
        emptyState.style.display = 'block';
        return;
    }

    // Sort order
    if (appState.sortOrder === 'newest') {
        processedReleases.sort((a, b) => new Date(b.updated) - new Date(a.updated));
    } else {
        processedReleases.sort((a, b) => new Date(a.updated) - new Date(b.updated));
    }

    // Toggle view mode class
    if (appState.viewMode === 'grid') {
        timelineContainer.classList.add('grid-mode');
    } else {
        timelineContainer.classList.remove('grid-mode');
    }

    // Generate HTML
    emptyState.style.display = 'none';
    timelineContainer.innerHTML = '';
    timelineContainer.style.display = (appState.viewMode === 'grid') ? 'grid' : 'flex';

    processedReleases.forEach((release, index) => {
        const node = document.createElement('div');
        node.className = 'timeline-node';
        node.style.animationDelay = `${index * 50}ms`; // staggered animation delay

        // Extract day/month and year
        const dateParts = release.date.split(', ');
        const dayMonth = dateParts[0];
        const year = dateParts[1] || '';

        // Build HTML for items cards
        let cardsHtml = '';
        release.items.forEach(item => {
            const cardId = `card-${release.updated.replace(/[^a-zA-Z0-9]/g, '')}-${item.type}`;
            const shareLink = `${release.link}#${release.date.replace(/\s+/g, '_')}`;
            
            // Apply highlighting to type and content
            const highlightedType = highlightHTMLContent(item.type, q);
            const highlightedContent = highlightHTMLContent(item.content, q);

            cardsHtml += `
                <div class="release-card" id="${cardId}">
                    <div class="release-card-header">
                        <div class="release-badge-wrap">
                            <span class="release-badge ${item.type.toLowerCase()}">${highlightedType}</span>
                        </div>
                        <div class="release-card-actions">
                            <button class="card-action-btn tweet-btn" data-date="${release.date}" data-type="${item.type}" data-url="${shareLink}" title="Tweet this update">
                                <i class="fa-brands fa-x-twitter"></i>
                            </button>
                            <button class="card-action-btn copy-link-btn" data-url="${shareLink}" title="Copy link to this section">
                                <i class="fa-solid fa-link"></i>
                            </button>
                            <button class="card-action-btn copy-content-btn" title="Copy content to clipboard">
                                <i class="fa-regular fa-copy"></i>
                            </button>
                            <a href="${release.link}" target="_blank" class="card-action-btn" title="Open in official release notes">
                                <i class="fa-solid fa-arrow-up-right-from-square"></i>
                            </a>
                        </div>
                    </div>
                    <div class="release-card-body">
                        ${highlightedContent}
                    </div>
                </div>
            `;
        });

        node.innerHTML = `
            <div class="timeline-date-block">
                <span class="timeline-date-raw">${dayMonth}</span>
                <span class="timeline-date-year">${year}</span>
            </div>
            <div class="timeline-marker">
                <div class="timeline-marker-dot"></div>
            </div>
            <div class="timeline-cards-container">
                ${cardsHtml}
            </div>
        `;

        timelineContainer.appendChild(node);
    });

    // Attach clipboard listener to copy link buttons
    document.querySelectorAll('.copy-link-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const url = btn.getAttribute('data-url');
            copyToClipboard(url);
            
            const icon = btn.querySelector('i');
            icon.className = 'fa-solid fa-check text-success';
            setTimeout(() => {
                icon.className = 'fa-solid fa-link';
            }, 1500);
        });
    });

    // Attach clipboard listener to copy content buttons
    document.querySelectorAll('.copy-content-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const card = btn.closest('.release-card');
            const bodyEl = card.querySelector('.release-card-body');
            const plainText = bodyEl.textContent || bodyEl.innerText || "";
            
            navigator.clipboard.writeText(plainText.trim()).then(() => {
                showToast('Content copied to clipboard!', 'success');
                const icon = btn.querySelector('i');
                icon.className = 'fa-solid fa-check text-success';
                setTimeout(() => {
                    icon.className = 'fa-regular fa-copy';
                }, 1500);
            }).catch(err => {
                showToast('Failed to copy content', 'error');
            });
        });
    });

    // Attach listener for Tweet buttons
    document.querySelectorAll('.tweet-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const card = btn.closest('.release-card');
            const date = btn.getAttribute('data-date');
            const type = btn.getAttribute('data-type');
            const shareLink = btn.getAttribute('data-url');
            
            // Get plain text of body content
            const bodyEl = card.querySelector('.release-card-body');
            const plainText = bodyEl.textContent || bodyEl.innerText || "";
            
            // Build tweet text
            const maxTweetLength = 280;
            const hashTags = "\n\n#BigQuery #GoogleCloud #GCP";
            const linkText = `\n\nRead more: ${shareLink}`;
            
            const header = `BigQuery Update (${date}) - [${type}]:\n`;
            
            // Available length
            const reservedLength = header.length + linkText.length + hashTags.length;
            const availableLength = maxTweetLength - reservedLength;
            
            let contentSnippet = plainText.trim().replace(/\s+/g, ' '); // Clean whitespaces
            if (contentSnippet.length > availableLength) {
                contentSnippet = contentSnippet.substring(0, availableLength - 3) + "...";
            }
            
            const tweetText = `${header}${contentSnippet}${linkText}${hashTags}`;
            const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
            
            window.open(tweetUrl, '_blank');
            showToast('Opening Twitter/X composer...', 'info');
        });
    });
}

// Show custom toast notification
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let iconClass = 'fa-solid fa-circle-check';
    if (type === 'error') iconClass = 'fa-solid fa-circle-xmark';
    if (type === 'info') iconClass = 'fa-solid fa-circle-info';

    toast.innerHTML = `
        <i class="${iconClass}"></i>
        <span class="toast-message">${message}</span>
        <button class="toast-close"><i class="fa-solid fa-xmark"></i></button>
    `;

    toastContainer.appendChild(toast);

    // Auto remove toast after 4s
    const timeoutId = setTimeout(() => {
        removeToast(toast);
    }, 4000);

    // Manual close
    toast.querySelector('.toast-close').addEventListener('click', () => {
        clearTimeout(timeoutId);
        removeToast(toast);
    });
}

// Remove toast utility
function removeToast(toast) {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(20px)';
    setTimeout(() => {
        toast.remove();
    }, 300);
}

// Export filtered releases to CSV
function exportToCSV() {
    if (appState.releases.length === 0) {
        showToast('No data available to export', 'error');
        return;
    }

    const q = appState.searchQuery;
    const filter = appState.activeFilter;
    
    // Construct CSV Header
    let csvContent = "Date,Type,Content,Link\n";
    let exportCount = 0;

    appState.releases.forEach(release => {
        // Filter items matching query and category
        release.items.forEach(item => {
            const matchesCategory = (filter === 'all' || item.type === filter);
            if (!matchesCategory) return;

            if (q) {
                const matchesSearch = 
                    release.date.toLowerCase().includes(q) ||
                    item.type.toLowerCase().includes(q) ||
                    item.content.toLowerCase().includes(q);
                if (!matchesSearch) return;
            }

            // Extract plaintext content (strip HTML tags)
            const tempDiv = document.createElement("div");
            tempDiv.innerHTML = item.content;
            const plainContent = tempDiv.textContent || tempDiv.innerText || "";

            const row = [
                release.date,
                item.type,
                plainContent.trim(),
                release.link
            ];

            const csvRow = row.map(val => {
                let stringVal = String(val);
                // Escape double quotes
                stringVal = stringVal.replace(/"/g, '""');
                // Wrap in quotes if needed
                if (stringVal.includes(',') || stringVal.includes('"') || stringVal.includes('\n') || stringVal.includes('\r')) {
                    stringVal = `"${stringVal}"`;
                }
                return stringVal;
            }).join(",");

            csvContent += csvRow + "\n";
            exportCount++;
        });
    });

    if (exportCount === 0) {
        showToast('No filtered items to export', 'error');
        return;
    }

    // Trigger CSV download
    try {
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `bigquery_release_notes_${new Date().toISOString().slice(0, 10)}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast(`Successfully exported ${exportCount} items to CSV!`, 'success');
    } catch (err) {
        console.error('Error exporting CSV:', err);
        showToast('Failed to export CSV', 'error');
    }
}
