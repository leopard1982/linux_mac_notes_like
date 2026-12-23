import QtQuick
import QtQuick.Layouts 1.1
import org.kde.plasma.core as PlasmaCore
import org.kde.plasma.components 3.0 as PlasmaComponents3
import org.kde.kwin 3.0 as KWin
import org.kde.kirigami 2.20 as Kirigami

KWin.TabBoxSwitcher {
    id: tabBox

    Instantiator {
        active: tabBox.visible
        delegate: PlasmaCore.Dialog {
            location: PlasmaCore.Types.Floating
            visible: true
            flags: Qt.Popup | Qt.X11BypassWindowManagerHint
            x: tabBox.screenGeometry.x + tabBox.screenGeometry.width * 0.5 - dialogMainItem.width * 0.5
            y: tabBox.screenGeometry.y + tabBox.screenGeometry.height * 0.5 - dialogMainItem.height * 0.5

            mainItem: FocusScope {
                id: dialogMainItem
                focus: true

                readonly property int iconSize: 72
                readonly property int cellW: iconSize + 28
                readonly property int cellH: iconSize + 28
                readonly property int maxW: tabBox.screenGeometry.width * 0.92
                readonly property int perRow: Math.max(1, Math.floor(maxW / cellW))

                width: Math.max(cellW, Math.min(list.count, perRow) * cellW)
                height: cellH + 34

                ListView {
                    id: list
                    anchors.top: parent.top
                    anchors.horizontalCenter: parent.horizontalCenter
                    width: Math.min(count * dialogMainItem.cellW, dialogMainItem.maxW)
                    height: dialogMainItem.cellH
                    orientation: ListView.Horizontal
                    model: tabBox.model
                    currentIndex: tabBox.currentIndex
                    focus: true
                    keyNavigationWraps: true
                    highlightMoveDuration: 0
                    interactive: false
                    clip: false

                    delegate: MouseArea {
                        width: dialogMainItem.cellW
                        height: dialogMainItem.cellH
                        hoverEnabled: true
                        readonly property bool cur: index === tabBox.currentIndex
                        onClicked: tabBox.model.activate(index)

                        Rectangle {
                            anchors.fill: parent
                            anchors.margins: 2
                            radius: 16
                            color: Qt.rgba(0.04, 0.52, 1.0, 0.22)
                            border.width: 3
                            border.color: "#0a84ff"
                            visible: cur
                        }
                        Rectangle {
                            visible: cur
                            width: 7; height: 7; radius: 3.5
                            color: "#0a84ff"
                            anchors.horizontalCenter: parent.horizontalCenter
                            anchors.bottom: parent.bottom
                            anchors.bottomMargin: 7
                        }
                        Kirigami.Icon {
                            anchors.centerIn: parent
                            width: dialogMainItem.iconSize
                            height: dialogMainItem.iconSize
                            source: model.icon
                            opacity: model.minimized ? 0.6 : 1.0
                            scale: cur ? 1.12 : 1.0
                            anchors.verticalCenterOffset: cur ? -4 : 0
                        }
                        PlasmaComponents3.Label {
                            visible: cur
                            anchors.top: parent.bottom
                            anchors.horizontalCenter: parent.horizontalCenter
                            width: Math.max(parent.width, 220)
                            height: 28
                            text: model.caption
                            horizontalAlignment: Text.AlignHCenter
                            verticalAlignment: Text.AlignVCenter
                            elide: Text.ElideRight
                            textFormat: Text.PlainText
                            font.pointSize: 11
                            font.weight: Font.Medium
                        }
                    }
                    onCurrentIndexChanged: tabBox.currentIndex = list.currentIndex
                }

                Keys.onPressed: event => {
                    if (event.key == Qt.Key_Left) list.decrementCurrentIndex();
                    else if (event.key == Qt.Key_Right) list.incrementCurrentIndex();
                    else return;
                    list.currentIndexChanged();
                }
            }
        }
    }
}
