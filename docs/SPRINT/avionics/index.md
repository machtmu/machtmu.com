---
title: SPRINT Avionics
description: The Avionics team brings rockets to life with custom PCBs and flight weight electronics.
image: https://machtmu.com/assets/share/sprint-avionics.jpg
hide:
  - path
  - footer
---


# SPRINT Avionics

<style>
.avionics-modules {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  grid-auto-rows: clamp(8rem, 18vw, 12rem);
  gap: 1rem;
  margin-block: 1.5rem;
}

.avionics-modules a {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  text-align: center;
  font-size: 0.72rem;
  font-style: italic;
}

.avionics-modules img {
  flex: 1 1 0;
  width: 100%;
  min-height: 0;
  max-height: none;
  object-fit: contain;
}

.avionics-modules .avionics-backplate {
  grid-row: span 2;
}

@media (max-width: 36em) {
  .avionics-modules {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-auto-rows: clamp(7rem, 42vw, 10rem);
  }
}
</style>

<div class="avionics-modules">
  <a href="PCB-Modules/sensors/">
    <img loading="lazy" decoding="async" src="https://raw.githubusercontent.com/machtmu/4in-sensors/refs/heads/main/images/board.front.png" alt="">
    <span>Sensors</span>
  </a>
  <a href="PCB-Modules/power/">
    <img loading="lazy" decoding="async" src="/SPRINT/avionics/archive/old/PCB-Modules/power/0.0.2/thumbnail.jpg" alt="">
    <span>Power 0.0.2</span>
  </a>
  <a href="PCB-Modules/status/">
    <img loading="lazy" decoding="async" src="https://raw.githubusercontent.com/machtmu/4in-status/refs/heads/main/images/board.front.png" alt="">
    <span>Status</span>
  </a>
  <a class="avionics-backplate" href="PCB-Modules/backplate/">
    <img loading="lazy" decoding="async" src="https://raw.githubusercontent.com/machtmu/4in-backplate/refs/heads/main/images/board.front.png" alt="">
    <span>Backplate</span>
  </a>
  <a href="PCB-Modules/powersim/">
    <img loading="lazy" decoding="async" src="https://raw.githubusercontent.com/machtmu/4in-powersim/refs/heads/main/images/board.front.png" alt="">
    <span>PowerSim</span>
  </a>
  <a href="PCB-Modules/recovery/">
    <img loading="lazy" decoding="async" src="https://raw.githubusercontent.com/machtmu/4in-recovery/refs/heads/main/images/board.front.png" alt="">
    <span>Recovery</span>
  </a>
  <a href="PCB-Modules/antenna/">
    <img loading="lazy" decoding="async" src="https://raw.githubusercontent.com/machtmu/4in-antenna/refs/heads/main/images/board.front.png" alt="">
    <span>Antenna</span>
  </a>
</div>

<div align="center" style="display:flex; justify-content:center; gap:12px; flex-wrap:wrap; align-items:center;">
  <img loading="lazy" decoding="async" src="https://raw.githubusercontent.com/machtmu/4in-avionics/refs/heads/main/exports/images/avionics_rack.PNG" alt="Avionics CAD 1" style="max-width:48%; height:auto;" />
  <img loading="lazy" decoding="async" src="cad/avionics.jpeg" alt="Avionics CAD 2" style="max-width:48%; height:auto;" />
</div>
<p align="center" class="image-caption">Avionics CAD Render</p>


---

## About the Avionics Team

The Avionics team brings rockets to life with custom PCBs and flight weight electronics. The team works on flight computers, GPS, antenna systems, radios, sensors, and power systems to ensure reliable telemetry and fault protection. This team specializes in electronics, embedded systems, and hardware integration for rocket control systems.

## Overview of System

The avionics system is composed of five  modules interconnected through CAN bus. These modules are: [Power](PCB-Modules/power.md), [Sensors](PCB-Modules/sensors.md), [GPS](PCB-Modules/gps.md), [Antenna](PCB-Modules/antenna.md), and [Recovery](PCB-Modules/recovery.md). The backplate features PCIe slots, and connects all the modules.

## Requirements and Design Goals

The primary goal of the 4-inch avionics system is to enable learning. This will be the first system of many. 

### Primary Functional Requirements

- Don't be janky.
- Fully open-source.
- Assemblable by JLCPCB.
- Incorporate all known best practices to enable scalability.
- It will be a CAN-enabled system in a 4-inch diameter form factor.

### Battery

The system will use a SRAD battery pack for custom-built boards, and COTS components will use a commercial battery pack. For the first launch, a 2s 2p pack inspired by [this video](https://www.youtube.com/watch?v=3dD5KmM8ciU) will be used.

## Improvements for the Next Version

- **USB Multiplexer**: Controlled by a Raspberry Pi Zero. The backplate will host the MUX, enabling digital reboots and removal of USB ports except on the Pi Zero.
- **Programmable Power MUX**: Allows remote rebooting of components.
- **Ethernet**: Inclusion for data transmission.
- **Camera Transmission**
- **USB Protection IC**
- **Auto fuel fill**
