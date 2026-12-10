// Cross-Exam Chronicles — Focus Meter & Tactical Attorney Skill Bar

export class SkillBar {
  constructor(pipsContainer, buttonsMap, onUseSkill) {
    this.pipsContainer = pipsContainer;
    this.buttons = buttonsMap;
    this.onUseSkill = onUseSkill;

    Object.entries(this.buttons).forEach(([skillId, btn]) => {
      if (btn) {
        btn.addEventListener("click", () => this.onUseSkill(skillId));
      }
    });
  }

  render(state) {
    // Render 4 Focus Pips
    this.pipsContainer.innerHTML = "";
    for (let i = 0; i < state.maxFocus; i++) {
      const pip = document.createElement("div");
      pip.className = "focus-pip" + (i < state.focus ? " filled" : "");
      this.pipsContainer.appendChild(pip);
    }

    const inEvidence = state.phase === "EVIDENCE";
    const inRebuttal = state.phase === "REBUTTAL";

    if (this.buttons.press) {
      this.buttons.press.disabled = !(state.focus >= 1 && inEvidence && !state.pressActive);
    }
    if (this.buttons.strike) {
      this.buttons.strike.disabled = !(state.focus >= 2 && inRebuttal && state.struckOptions.length === 0);
    }
    if (this.buttons.recess) {
      this.buttons.recess.disabled = !(state.focus >= 3 && (inEvidence || inRebuttal));
    }
    if (this.buttons.summation) {
      this.buttons.summation.disabled = !(state.focus >= 4 && inEvidence && !state.zoneModeActive);
    }
  }
}
