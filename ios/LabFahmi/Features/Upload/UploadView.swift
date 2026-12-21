import PhotosUI
import SwiftUI

/// Screen 1 (like the web's Upload.jsx): choose or take a photo of the report, pick the sex, then read it.
struct UploadView: View {
    let model: AppModel
    @State private var pickerItem: PhotosPickerItem?
    @State private var showCamera = false

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 24) {
                VStack(alignment: .leading, spacing: 8) {
                    Text("upload.title")
                        .font(.largeTitle.bold())
                        .accessibilityAddTraits(.isHeader)
                    Text("upload.subtitle")
                        .foregroundStyle(.secondary)
                }

                photoBox

                VStack(alignment: .leading, spacing: 12) {
                    HStack(spacing: 12) {
                        if CameraPicker.isAvailable {
                            Button { showCamera = true } label: {
                                Label("upload.camera", systemImage: "camera").frame(maxWidth: .infinity)
                            }
                            .accessibilityIdentifier("upload.camera")
                        }
                        PhotosPicker(selection: $pickerItem, matching: .images) {
                            Label("upload.library", systemImage: "photo.on.rectangle").frame(maxWidth: .infinity)
                        }
                        .accessibilityIdentifier("upload.library")
                    }
                    .buttonStyle(.bordered)
                    .controlSize(.large)

                    Button("upload.sample") { model.loadSample() }
                        .font(.subheadline.weight(.medium))
                        .accessibilityIdentifier("upload.sample")
                }
                .disabled(model.isReading)

                SexPicker(selection: Binding(get: { model.sex }, set: { model.sex = $0 }))
                    .disabled(model.isReading)

                if let failure = model.failure {
                    Label(message(for: failure), systemImage: "exclamationmark.triangle")
                        .font(.subheadline)
                        .foregroundStyle(Theme.abnormal)
                        .padding()
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .background(Theme.abnormal.opacity(0.1), in: .rect(cornerRadius: 12))
                }

                explainButton

                PhotoTips()
            }
            .padding(20)
            .frame(maxWidth: 700)
            .frame(maxWidth: .infinity)
        }
        .navigationTitle(Text(verbatim: "Lab Fahmi"))
        .navigationBarTitleDisplayMode(.inline)
        .toolbar { AppToolbar(model: model) }
        .fullScreenCover(isPresented: $showCamera) {
            CameraPicker { model.choose($0) }.ignoresSafeArea()
        }
        .onChange(of: pickerItem) { _, item in
            guard let item else { return }
            pickerItem = nil
            Task { model.choose(imageData: try? await item.loadTransferable(type: Data.self)) }
        }
    }

    @ViewBuilder
    private var photoBox: some View {
        if let photo = model.photo {
            Image(uiImage: photo)
                .resizable()
                .scaledToFit()
                .frame(maxHeight: 360)
                .frame(maxWidth: .infinity)
                .clipShape(.rect(cornerRadius: 16))
                .accessibilityLabel(Text("upload.photo.label"))
        } else {
            VStack(spacing: 10) {
                Image(systemName: "doc.text.viewfinder")
                    .font(.system(size: 40))
                    .foregroundStyle(Theme.primary)
                Text("upload.empty")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .multilineTextAlignment(.center)
            }
            .frame(maxWidth: .infinity, minHeight: 180)
            .padding()
            .background(.background.secondary, in: .rect(cornerRadius: 16))
            .overlay(RoundedRectangle(cornerRadius: 16).strokeBorder(style: StrokeStyle(lineWidth: 1.5, dash: [6])).foregroundStyle(.tertiary))
            .accessibilityElement(children: .combine)
        }
    }

    private var explainButton: some View {
        VStack(spacing: 10) {
            Button { model.explain() } label: {
                HStack(spacing: 8) {
                    if model.isReading {
                        ProgressView().tint(.white)
                        Text("upload.reading")
                    } else {
                        Text("upload.explain")
                        Image(systemName: "arrow.forward")
                    }
                }
                .frame(maxWidth: .infinity)
            }
            .buttonStyle(.borderedProminent)
            .controlSize(.large)
            .disabled(model.photo == nil || model.isReading)
            .accessibilityIdentifier("upload.explain")

            if model.isReading {
                Button("common.cancel", role: .cancel) { model.cancel() }
            }
        }
    }

    private func message(for failure: AppModel.Failure) -> LocalizedStringKey {
        switch failure {
        case .unreadableImage: "error.unreadableImage"
        case .readingFailed: "error.readingFailed"
        case .sampleMissing: "error.sampleMissing"
        }
    }
}

/// Three-way choice: some normal ranges (like hemoglobin) differ for men and women.
/// "From the report" reads "Sex: Male/Female" from the photo.
struct SexPicker: View {
    @Binding var selection: Sex?

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("sex.legend")
                .font(.subheadline.weight(.medium))
            Picker(selection: $selection) {
                Text("sex.fromReport").tag(Sex?.none)
                Text("sex.male").tag(Sex?.some(.male))
                Text("sex.female").tag(Sex?.some(.female))
            } label: {
                Text("sex.legend")
            }
            .pickerStyle(.segmented)
        }
    }
}

/// Short tips for taking a photo the app can read (the web's PhotoTips.jsx).
struct PhotoTips: View {
    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("tips.title")
                .font(.headline)
            tip("sun.max", "tips.light")
            tip("viewfinder", "tips.focus")
            tip("arrow.up.left.and.arrow.down.right", "tips.flat")
            tip("checkmark.shield", "tips.privacy")
        }
        .padding()
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(.background.secondary, in: .rect(cornerRadius: 16))
    }

    private func tip(_ symbol: String, _ text: LocalizedStringKey) -> some View {
        Label {
            Text(text).font(.subheadline).foregroundStyle(.secondary)
        } icon: {
            Image(systemName: symbol).foregroundStyle(Theme.primary)
        }
    }
}
