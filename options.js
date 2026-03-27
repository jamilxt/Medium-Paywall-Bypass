// Default settings
const DEFAULT_MIRROR_URL = "https://freedium-mirror.cfd/";
const DEFAULT_TRIGGER = "manual";
const DEFAULT_DESTINATION = "current";
const DEFAULT_BUTTON_POSITION = "bottom_center";

// Toggle Visibility of Position setting
const updateVisibility = () => {
  const trigger = document.getElementById('bypassTrigger').value;
  const posGroup = document.getElementById('posGroup');
  const dstGroup = document.getElementById('dstGroup');
  
  if (trigger === 'manual') {
    posGroup.style.display = 'block';
    dstGroup.style.display = 'block';
  } else {
    posGroup.style.display = 'none';
    dstGroup.style.display = 'none';
  }
};

// Saves options to chrome.storage
const saveOptions = () => {
  const mirrorUrl = document.getElementById('mirrorUrl').value;
  const bypassTrigger = document.getElementById('bypassTrigger').value;
  const openDestination = document.getElementById('openDestination').value;
  const buttonPosition = document.getElementById('buttonPosition').value;

  chrome.storage.sync.set(
    { 
      bypassMirrorUrl: mirrorUrl, 
      bypassTrigger: bypassTrigger, 
      openDestination: openDestination, 
      buttonPosition: buttonPosition 
    },
    () => {
      // Update status to let user know options were saved.
      const status = document.getElementById('status');
      status.textContent = 'Settings saved.';
      setTimeout(() => {
        status.textContent = '';
      }, 2000);
    }
  );
};

// Restores select box and text field state using the preferences
// stored in chrome.storage.
const restoreOptions = () => {
  chrome.storage.sync.get(
    { 
      bypassMirrorUrl: DEFAULT_MIRROR_URL, 
      bypassTrigger: DEFAULT_TRIGGER,
      openDestination: DEFAULT_DESTINATION,
      buttonPosition: DEFAULT_BUTTON_POSITION 
    },
    (items) => {
      document.getElementById('mirrorUrl').value = items.bypassMirrorUrl;
      document.getElementById('bypassTrigger').value = items.bypassTrigger;
      document.getElementById('openDestination').value = items.openDestination;
      document.getElementById('buttonPosition').value = items.buttonPosition;
      
      updateVisibility();
    }
  );
};

document.addEventListener('DOMContentLoaded', restoreOptions);
document.getElementById('saveBtn').addEventListener('click', saveOptions);
document.getElementById('bypassTrigger').addEventListener('change', updateVisibility);
