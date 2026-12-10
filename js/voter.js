
import { supabase } from "./supabase.js";

// HTML elements
const welcomeName = document.getElementById("welcomeName");
const voterName = document.getElementById("voterName");
const studentId = document.getElementById("studentId");
const voterEmail = document.getElementById("voterEmail");
const eligibility = document.getElementById("eligibility");
const electionsContainer = document.getElementById("electionsContainer");
const statusMessage = document.getElementById("statusMessage");
const logoutBtn = document.getElementById("logoutBtn");

let currentVoter = null;

// Display messages
function showMessage(message, type = "") {
    if (!statusMessage) return;

    statusMessage.textContent = message;
    statusMessage.className = `status-message ${type}`;
}

// Escape HTML
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// Load voter dashboard
async function loadDashboard() {
    try {
        showMessage("Loading your dashboard...");

        const { data: { user }, error: authError } =
            await supabase.auth.getUser();

        if (authError) throw authError;

        if (!user) {
            window.location.href = "login.html";
            return;
        }

        // Fetch profile
        const { data: profile, error: profileError } = await supabase
            .from("profiles")
            .select("id, full_name, role")
            .eq("id", user.id)
            .maybeSingle();

        if (profileError) throw profileError;

        if (!profile) {
            throw new Error("Your profile was not found. Please contact the administrator.");
        }

        if (profile.role !== "voter") {
            showMessage("This dashboard is only for voter accounts.", "error");
            return;
        }

        // Fetch voter record
        const { data: voter, error: voterError } = await supabase
            .from("voters")
            .select("id, profile_id, name, email, student_id, is_eligible")
            .eq("profile_id", user.id)
            .maybeSingle();

        if (voterError) throw voterError;

        if (!voter) {
            throw new Error(
                "Your voter record was not found. Please ask the administrator to verify your account."
            );
        }

        currentVoter = voter;

        // Display voter information
        welcomeName.textContent = voter.name;
        voterName.textContent = voter.name;
        studentId.textContent = voter.student_id;
        voterEmail.textContent = voter.email;

        eligibility.textContent = voter.is_eligible
            ? "Eligible"
            : "Not Eligible";

        if (!voter.is_eligible) {
            showMessage(
                "Your account is not eligible to vote. You can still view completed election results.",
                "error"
            );
        } else {
            showMessage("");
        }

        // Load elections even if voter is ineligible,
        // so completed results can still be viewed.
        await loadElections();

    } catch (error) {
        console.error("Voter dashboard error:", error);

        showMessage(
            error.message || "Unable to load your dashboard.",
            "error"
        );

        electionsContainer.textContent =
            "Unable to load voter information.";
    }
}

// Load elections and candidates
async function loadElections() {
    electionsContainer.textContent = "Loading elections...";

    const { data: elections, error: electionError } = await supabase
        .from("elections")
        .select("id, title, description, start_time, end_time, status")
        .order("start_time", { ascending: false });

    if (electionError) throw electionError;

    if (!elections || elections.length === 0) {
        electionsContainer.textContent = "No elections are available.";
        return;
    }

    // Find elections in which this voter has already voted
    const { data: participation, error: participationError } =
        await supabase
            .from("voter_participation")
            .select("election_id")
            .eq("voter_id", currentVoter.id);

    if (participationError) throw participationError;

    const votedElectionIds = new Set(
        (participation || []).map(item => Number(item.election_id))
    );

    // Fetch candidates
    const electionIds = elections.map(election => election.id);

    const { data: candidates, error: candidateError } = await supabase
        .from("candidates")
        .select("id, election_id, name, department, manifesto")
        .in("election_id", electionIds)
        .order("id");

    if (candidateError) throw candidateError;

    electionsContainer.innerHTML = "";

    const now = new Date();

    elections.forEach(election => {
        const electionCandidates = (candidates || []).filter(
            candidate =>
                Number(candidate.election_id) === Number(election.id)
        );

        const hasVoted = votedElectionIds.has(Number(election.id));

        const starts = new Date(election.start_time);
        const ends = new Date(election.end_time);

        const canVote =
            election.status === "active" &&
            now >= starts &&
            now <= ends &&
            !hasVoted &&
            currentVoter.is_eligible;

        // Results are available to voters only after completion and end time.
        const resultsAvailable =
            election.status === "completed" &&
            now > ends;

        const electionCard = document.createElement("div");
        electionCard.className = "election-card";

        electionCard.innerHTML = `
            <h2>${escapeHTML(election.title)}</h2>

            <p>
                ${escapeHTML(
                    election.description || "No description available."
                )}
            </p>

            <p>
                <strong>Status:</strong>
                ${escapeHTML(election.status)}
            </p>

            <p>
                <strong>Starts:</strong>
                ${escapeHTML(starts.toLocaleString())}
            </p>

            <p>
                <strong>Ends:</strong>
                ${escapeHTML(ends.toLocaleString())}
            </p>

            <h3>
                ${resultsAvailable ? "Election Candidates" : "Choose Your Candidate"}
            </h3>

            <div class="candidate-grid">
                ${
                    electionCandidates.length
                    ? electionCandidates.map(candidate => `
                        <div class="candidate-card">
                            <h3>${escapeHTML(candidate.name)}</h3>

                            <p>
                                <strong>Department:</strong>
                                ${escapeHTML(
                                    candidate.department || "Not specified"
                                )}
                            </p>

                            <p>
                                ${escapeHTML(candidate.manifesto || "")}
                            </p>

                            ${
                                resultsAvailable
                                ? ""
                                : `
                                    <button
                                        class="vote-btn"
                                        data-election="${Number(election.id)}"
                                        data-candidate="${Number(candidate.id)}"
                                        ${canVote ? "" : "disabled"}
                                    >
                                        ${
                                            hasVoted
                                            ? "Already Voted"
                                            : canVote
                                                ? "Vote"
                                                : "Voting Unavailable"
                                        }
                                    </button>
                                `
                            }
                        </div>
                    `).join("")
                    : "<p>No candidates added to this election yet.</p>"
                }
            </div>

            ${
                resultsAvailable
                ? `
                    <p class="success">
                        This election has been completed.
                    </p>

                    <button
                        class="vote-btn results-btn"
                        data-results-election="${Number(election.id)}"
                    >
                        View Results
                    </button>
                `
                : hasVoted
                    ? `<p class="success">
                        Your vote has been recorded for this election.
                       </p>`
                    : election.status === "completed"
                        ? "<p>Results will be available after the election end time.</p>"
                        : !canVote
                            ? "<p>Voting is currently unavailable for this election.</p>"
                            : ""
            }
        `;

        electionsContainer.appendChild(electionCard);
    });
}

// Handle Vote and View Results buttons
electionsContainer.addEventListener("click", async event => {

    // View Results button
    const resultsButton = event.target.closest(".results-btn");

    if (resultsButton) {
        const electionId = Number(
            resultsButton.dataset.resultsElection
        );

        window.location.href =
            `results.html?electionId=${encodeURIComponent(electionId)}`;

        return;
    }

    // Vote button
    const button = event.target.closest(".vote-btn");

    if (!button || button.disabled) return;

    const electionId = Number(button.dataset.election);
    const candidateId = Number(button.dataset.candidate);

    const confirmed = window.confirm(
        "Are you sure you want to cast your vote? " +
        "You cannot vote again in this election."
    );

    if (!confirmed) return;

    button.disabled = true;
    button.textContent = "Submitting...";

    try {
        const { error } = await supabase.rpc("cast_vote", {
            p_election_id: electionId,
            p_candidate_id: candidateId
        });

        if (error) throw error;

        showMessage(
            "Your vote has been submitted successfully!",
            "success"
        );

        await loadElections();

    } catch (error) {
        console.error("Vote submission error:", error);

        showMessage(
            error.message || "Unable to submit your vote.",
            "error"
        );

        button.disabled = false;
        button.textContent = "Vote";
    }
});

// Logout
logoutBtn.addEventListener("click", async () => {
    logoutBtn.disabled = true;

    const { error } = await supabase.auth.signOut();

    if (error) {
        showMessage(error.message, "error");
        logoutBtn.disabled = false;
        return;
    }

    window.location.href = "login.html";
});

// Start dashboard
loadDashboard();
