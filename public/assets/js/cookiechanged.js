(function () {
  'use strict';

  /*FIRE cookieEvent EVENT WHEN THE PAGE IS LOADED TO
        CHECK IF USER CHANGED THE COOKIE VALUE */

  document.addEventListener('DOMContentLoaded', function (e) {
    e.target.dispatchEvent(cookieEvent);
  });

  var cookieEvent = new CustomEvent('cookieChanged', {
    bubbles: true,
    detail: {
      cookieValue: document.cookie,
      checkChange: () => {
        if (cookieEvent.detail.cookieValue != document.cookie) {
          cookieEvent.detail.cookieValue = document.cookie;
          return 1;
        } else {
          return 0;
        }
      },
      listenCheckChange: () => {
        setInterval(function () {
          if (cookieEvent.detail.checkChange() == 1) {
            cookieEvent.detail.changed = true;
            //fire the event
            cookieEvent.target.dispatchEvent(cookieEvent);
          } else {
            cookieEvent.detail.changed = false;
          }
        }, 1000);
      },
      changed: false,
    },
  });

  function getCookie(name) {
    var value = `; ${document.cookie}`;
    var parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(';').shift();
  }

  function getCookie(name) {
    var pattern = RegExp(name + '=.[^;]*');
    var matched = document.cookie.match(pattern);
    if (matched) {
      var cookie = matched[0].split('=');
      return cookie[1];
    }
    return false;
  }

  document.addEventListener('cookieChanged', function (e) {
    e.detail.listenCheckChange();
    var cookieAccepted = getCookie('acceptCookies');
    if (cookieAccepted === 'true') {
      var s1 = document.createElement('script');
      s1.src = 'https://www.googletagmanager.com/gtag/js?id=G-DF6G4LZ36J';
      s1.async = true;
      document.head.appendChild(s1);

      window.dataLayer = window.dataLayer || [];
      function gtag() {
        dataLayer.push(arguments);
      }
      gtag('js', new Date());
      gtag('config', 'G-DF6G4LZ36J');
      // gtag('config', 'G-DF6G4LZ36J', {
      //   page_path: window.location.pathname,
      // });
    } else {
      function deleteAllCookies() {
        const cookies = document.cookie.split(';');

        for (let i = 0; i < cookies.length; i++) {
          const cookie = cookies[i];
          const eqPos = cookie.indexOf('=');
          const name = eqPos > -1 ? cookie.substr(0, eqPos) : cookie;
          document.cookie =
            name + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/';
        }
      }

      deleteAllCookies();

      var cookieAlert = document.querySelector('.cookiealert');
      if (!cookieAlert) {
        return;
      }
      cookieAlert.offsetHeight;
      cookieAlert.classList.add('show');
    }
  });
})();
