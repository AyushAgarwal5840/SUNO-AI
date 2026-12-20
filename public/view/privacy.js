export const privacyHTML=status=>`<section id="privacyPanel">
  <p role="status" id="connection"></p>
  <h3>In this tab</h3>
  <p>SUNO checks final transcripts, applies Cedar rules and answers trip questions here. Demo and text tests do not use the microphone. Automatic spoken alerts use voices the browser marks as local.</p>
  <p>Each history holds up to 60 records. Live listening drops low-confidence results and discards the text of unrelated, unclear and repeated announcements. Relevant unconfirmed text can remain for review. Confirmed trip changes keep their source text in a separate log. The demo uses sample transcripts.</p>
  <h3>Microphone and speech provider</h3>
  <p>Browser speech may send audio to its provider. Speaker mode sends short audio windows only to the local Whisper process on this computer. It uses memory for audio and deletes temporary transcript files after each request. Audio file tests use a separate test result and do not change your trip. AWS Cedar runs locally without credentials.</p>
  <p>The optional debugger shows drafts and up to eight final transcripts, including filtered speech, in this tab. Clear &amp; hide erases the panel. It also clears when the tab is hidden or 90 seconds after listening stops. History is separate.</p>
  <h3>Connectivity and sharing</h3>
  <p>${status} Local sharing is optional. Each enabled channel queues up to 60 new live railway changes here and sends the train number, event type, sequence and relevant numbers or departure time to this computer’s in-memory relay. Synthetic samples stay separate. No transcripts, passenger names, locations or audio go to the relay.</p>
  <p>Family code holders can view recent updates. Crowd participants see counts by train and update type. Stop each channel to revoke access and clear its data. Sessions expire after 30 minutes. Reloading clears tab data and requests removal. There are no accounts, analytics or database.</p>
  <p>After loading, the demo, text tests, timeline and assistant work without a connection. If live speech stops, try Start listening again once connected.</p>
</section>`;
