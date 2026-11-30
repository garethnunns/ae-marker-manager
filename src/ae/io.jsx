// Files and the network: reading a CSV file, writing one, and asking
// Reaper's web interface for its markers over a socket.

MM.io = (function () {
    // After Effects only lets scripts write files and use the network with
    // Settings > Scripting & Expressions > "Allow Scripts to Write Files and
    // Access Network" on.
    var ACCESS_NEEDED = 'Turn on "Allow Scripts to Write Files and Access Network" in After Effects\' ' +
        'Settings > Scripting & Expressions, then try again.';

    function hasAccess() {
        try {
            return app.preferences.getPrefAsLong('Main Pref Section', 'Pref_SCRIPTING_FILE_NETWORK_SECURITY') === 1;
        } catch (e) {
            return true;
        }
    }

    function requireAccess() {
        if (!hasAccess()) {
            throw new Error(ACCESS_NEEDED);
        }
    }

    function readText(file) {
        if (file.encoding !== 'BINARY') {
            file.encoding = 'UTF-8';
        }
        if (!file.open('r')) {
            throw new Error('Couldn\'t open ' + file.displayName + '.');
        }
        try {
            return file.read();
        } finally {
            file.close();
        }
    }

    function chooseCsv() {
        return File.openDialog('Choose a CSV file of markers', function (f) {
            return f instanceof Folder || /\.(csv|txt|tsv)$/i.test(f.name);
        }, false);
    }

    function saveCsv(defaultName, text) {
        requireAccess();
        var file = File.saveDialog('Save the markers as CSV', 'CSV:*.csv');
        if (!file) {
            return null;
        }
        if (!/\.csv$/i.test(file.name)) {
            file = new File(file.fsName + '.csv');
        }
        file.encoding = 'UTF-8';
        file.lineFeed = 'Windows';
        if (!file.open('w')) {
            throw new Error('Couldn\'t write ' + file.displayName + '.');
        }
        try {
            file.write(text);
        } finally {
            file.close();
        }
        return file;
    }

    // The raw text of Reaper's answer to /_/MARKER;REGION;TRANSPORT.
    function fetchReaper(host, port) {
        requireAccess();
        var where = host + ':' + port;
        var socket = new Socket();
        socket.timeout = 2;
        if (!socket.open(where, 'UTF-8')) {
            throw new Error('Couldn\'t reach Reaper at ' + where + '. Check Reaper is open with its web interface ' +
                'turned on (Preferences > Control/OSC/Web), on this address and port.');
        }
        var raw = '';
        try {
            socket.write(MM.reaper.buildRequest(host, port));
            var started = new Date().getTime();
            while (!socket.eof && socket.connected) {
                raw += socket.read(65536);
                if (new Date().getTime() - started > 5000) {
                    break;
                }
            }
        } finally {
            socket.close();
        }
        var response;
        try {
            response = MM.reaper.parseResponse(raw);
        } catch (e) {
            throw new Error('Something answered at ' + where + ', but not Reaper\'s web interface. Check the port.');
        }
        if (response.status >= 400) {
            throw new Error('Reaper answered with an error (HTTP ' + response.status + ').');
        }
        return response.body;
    }

    // After Effects' label colours, as set in its Preferences (read from its
    // preferences file, which scripts can read without asking), or the
    // defaults. Read again only when the file changes.
    var labelCache = null;
    function prefsFile() {
        var v = /^(\d+\.\d+)/.exec(app.version);
        if (!v) {
            return null;
        }
        var name = 'Adobe After Effects ' + v[1] + ' Prefs-indep-general.txt';
        var dir = $.os.indexOf('Windows') !== -1
            ? Folder.userData.fsName + '/Adobe/After Effects/' + v[1]
            : '~/Library/Preferences/Adobe/After Effects/' + v[1];
        return new File(dir + '/' + name);
    }
    function labelColours() {
        try {
            var file = prefsFile();
            if (file && file.exists) {
                var stamp = String(file.modified);
                if (!labelCache || labelCache.stamp !== stamp) {
                    file.encoding = 'BINARY';
                    labelCache = { stamp: stamp, labels: MM.colour.fromPrefs(readText(file)) };
                }
                if (labelCache.labels) {
                    return labelCache.labels;
                }
            }
        } catch (e) {}
        return MM.colour.LABELS;
    }

    // Opens a web page in the browser.
    // Opens a web page in the browser. Without the setting above After
    // Effects won't run the command, so it says so, with the address.
    function openUrl(url) {
        try {
            requireAccess();
            if ($.os.indexOf('Windows') !== -1) {
                system.callSystem('cmd /c start "" "' + url + '"');
            } else {
                system.callSystem('open "' + url + '"');
            }
        } catch (e) {
            alert(e.message + '\n\n' + url, 'Marker Manager');
        }
    }

    return {
        labelColours: labelColours,
        openUrl: openUrl,
        readText: readText,
        chooseCsv: chooseCsv,
        saveCsv: saveCsv,
        fetchReaper: fetchReaper,
        hasAccess: hasAccess
    };
})();
