export const privacyHTML=`<section id="privacyPanel">
  <p role="status" id="connection"></p>
  <h3>In this tab</h3>
  <p>SUNO checks final transcripts, applies Cedar rules and answers trip questions here. Demo and text tests do not use the microphone. Spoken alerts use voices the browser marks as local.</p>
  <p>Each history holds up to 60 records. Live listening drops low-confidence results and discards the text of unrelated, unclear and repeated announcements. Relevant unconfirmed text can remain for review. Confirmed trip changes keep their source text in a separate log. The demo uses sample transcripts.</p>
  <h3>Microphone and speech provider</h3>
  <p>Your browser may send audio to its speech service. SUNO does not record or store raw audio. This listener has no separate noise suppression or guaranteed offline recognition.</p>
  <h3>Connectivity and sharing</h3>
  <p>Sharing is off. No updates are queued or sent to a relay. There are no accounts, analytics or database. Reloading clears tab history, settings and trip changes.</p>
  <p>After loading, the demo, text tests, timeline and assistant work without a connection. If live speech stops, try Start listening again once connected.</p>
</section>`;
