import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { PresenceMode } from "./PresenceMode";

// Mock Web Audio API
const mockClose = jest.fn();
const mockGetUserMedia = jest.fn();
const mockMediaStreamTrackStop = jest.fn();

const mockAnalyser = {
  fftSize: 256,
  frequencyBinCount: 128,
  connect: jest.fn(),
  getByteFrequencyData: jest.fn((arr) => {
    for (let i = 0; i < arr.length; i++) {
      arr[i] = Math.floor(Math.random() * 256);
    }
  }),
};

const mockMediaStreamSource = {
  connect: jest.fn(),
};

const mockAudioContext = {
  createAnalyser: jest.fn(() => mockAnalyser),
  createMediaStreamSource: jest.fn(() => mockMediaStreamSource),
  close: mockClose,
};

const mockMediaStream = {
  getTracks: () => [{ stop: mockMediaStreamTrackStop }],
};

// Store original globals
const originalAudioContext = global.AudioContext;
const originalNavigator = global.navigator;

beforeAll(() => {
  // Mock requestAnimationFrame
  jest.spyOn(window, "requestAnimationFrame").mockImplementation((cb) =>
    setTimeout(cb, 16)
  );
  jest.spyOn(window, "cancelAnimationFrame").mockImplementation((id) =>
    clearTimeout(id)
  );
});

afterAll(() => {
  window.requestAnimationFrame.mockRestore();
  window.cancelAnimationFrame.mockRestore();
});

beforeEach(() => {
  jest.clearAllMocks();

  // Mock navigator.mediaDevices
  Object.defineProperty(global, "navigator", {
    value: {
      ...originalNavigator,
      mediaDevices: {
        getUserMedia: mockGetUserMedia,
      },
    },
    configurable: true,
  });

  // Mock AudioContext
  global.AudioContext = jest.fn(() => ({ ...mockAudioContext }));
  window.AudioContext = jest.fn(() => ({ ...mockAudioContext }));

  mockGetUserMedia.mockResolvedValue(mockMediaStream);
});

afterEach(() => {
  // Restore original globals
  global.AudioContext = originalAudioContext;
});

describe("PresenceMode", () => {
  describe("rendering", () => {
    it("should not render when isActive is false", () => {
      const { container } = render(
        <PresenceMode isActive={false} onToggle={jest.fn()} />
      );

      expect(container.firstChild).toBeNull();
    });

    it("should render when isActive is true", () => {
      render(<PresenceMode isActive={true} onToggle={jest.fn()} />);

      expect(screen.getByText("Presence Mode")).toBeInTheDocument();
    });

    it("should display the microphone toggle button", () => {
      render(<PresenceMode isActive={true} onToggle={jest.fn()} />);

      expect(screen.getByLabelText("Start recording")).toBeInTheDocument();
    });

    it("should display the audio visualization canvas", () => {
      render(<PresenceMode isActive={true} onToggle={jest.fn()} />);

      const canvas = document.querySelector(".waveform-canvas");
      expect(canvas).toBeInTheDocument();
    });

    it("should display the tips panel", () => {
      render(<PresenceMode isActive={true} onToggle={jest.fn()} />);

      expect(screen.getByText("Real-time Legal Tips")).toBeInTheDocument();
    });

    it("should show placeholder text when no tips are present", () => {
      render(<PresenceMode isActive={true} onToggle={jest.fn()} />);

      expect(
        screen.getByText("Start recording to receive legal guidance...")
      ).toBeInTheDocument();
    });
  });

  describe("recording toggle", () => {
    it("should attempt to start recording when toggle is clicked", async () => {
      render(<PresenceMode isActive={true} onToggle={jest.fn()} />);

      const toggleButton = screen.getByLabelText("Start recording");
      fireEvent.click(toggleButton);

      await waitFor(() => {
        expect(mockGetUserMedia).toHaveBeenCalledWith({ audio: true });
      });
    });

    it("should call onToggle callback when toggling", async () => {
      const mockOnToggle = jest.fn();
      render(<PresenceMode isActive={true} onToggle={mockOnToggle} />);

      const toggleButton = screen.getByLabelText("Start recording");
      fireEvent.click(toggleButton);

      await waitFor(() => {
        expect(mockOnToggle).toHaveBeenCalledWith(true);
      });
    });
  });

  describe("error handling", () => {
    it("should display error when microphone access is denied", async () => {
      mockGetUserMedia.mockRejectedValue(new Error("Permission denied"));

      render(<PresenceMode isActive={true} onToggle={jest.fn()} />);

      const toggleButton = screen.getByLabelText("Start recording");
      fireEvent.click(toggleButton);

      await waitFor(() => {
        expect(
          screen.getByText(
            "Unable to access microphone. Please check permissions."
          )
        ).toBeInTheDocument();
      });
    });
  });

  describe("accessibility", () => {
    it("should have proper aria-label for toggle button", () => {
      render(<PresenceMode isActive={true} onToggle={jest.fn()} />);

      const toggleButton = screen.getByRole("button", {
        name: /start recording/i,
      });
      expect(toggleButton).toBeInTheDocument();
    });

    it("should display presence mode header with icon", () => {
      render(<PresenceMode isActive={true} onToggle={jest.fn()} />);

      expect(screen.getByText("🎙️")).toBeInTheDocument();
    });
  });
});
