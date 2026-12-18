const year = document.querySelector('#current-year');
year.textContent = new Date().getFullYear();

const tabList = document.querySelector('.expertise-tabs');
const tabs = Array.from(tabList.querySelectorAll('[role="tab"]'));
const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
const stack = document.querySelector('#engineering-stack');
const stackPosition = document.querySelector('#stack-position');

function selectTab(selectedIndex) {
  tabs.forEach((tab, index) => {
    const isSelected = index === selectedIndex;
    tab.setAttribute('aria-selected', String(isSelected));
    tab.tabIndex = isSelected ? 0 : -1;
    panels[index].hidden = !isSelected;
  });

  stack.dataset.active = panels[selectedIndex].id;
  stackPosition.textContent = `0${selectedIndex + 1} / 03`;
}

tabs.forEach((tab, index) => {
  panels[index].setAttribute('role', 'tabpanel');
  panels[index].setAttribute('aria-labelledby', tab.id);
  panels[index].tabIndex = 0;
  tab.addEventListener('click', () => selectTab(index));
});

tabList.addEventListener('keydown', (event) => {
  const currentIndex = tabs.indexOf(event.target);
  let nextIndex;

  switch (event.key) {
    case 'ArrowRight':
      nextIndex = (currentIndex + 1) % tabs.length;
      break;
    case 'ArrowLeft':
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
      break;
    case 'Home':
      nextIndex = 0;
      break;
    case 'End':
      nextIndex = tabs.length - 1;
      break;
    default:
      return;
  }

  event.preventDefault();
  selectTab(nextIndex);
  tabs[nextIndex].focus();
});

selectTab(0);
tabList.hidden = false;

const copyButton = document.querySelector('.copy-email');
const contactEmail = document.querySelector('#contact-email');
const copyStatus = document.querySelector('#copy-status');
const emailAddress = contactEmail.getAttribute('href').replace('mailto:', '');

if (navigator.clipboard) {
  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(emailAddress);
      copyStatus.textContent = 'Email address copied.';
    } catch {
      copyStatus.textContent = emailAddress;
    }
  });
} else {
  copyStatus.textContent = emailAddress;
}
