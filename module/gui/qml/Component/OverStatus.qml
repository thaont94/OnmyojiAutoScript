import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import FluentUI
import "../Global/"

Item{

//    width: 200
    height: 40

    id: root
    property int runStatus: MainEvent.RunStatus.Init

    RowLayout{
        anchors.fill: parent
        spacing: 0
        FluText{
            id: menuName
            Layout.alignment: Qt.AlignVCenter
            text: translator.label(MainEvent.menuTitle, qsTranslate("FluTreeView", MainEvent.menuTitle))
            font: FluTextStyle.BodyStrong
        }
        RunStatusIcon{
            id: runStatusIcon
            Layout.alignment: Qt.AlignVCenter
            Layout.leftMargin: 20
            runStatus: root.runStatus
        }
        FluText{
            id:runStatusText
            Layout.alignment: Qt.AlignVCenter
            text: {
                switch (root.runStatus) {
                case MainEvent.RunStatus.Free: return qsTr("闲置")
                case MainEvent.RunStatus.Run: return qsTr("运行中")
                case MainEvent.RunStatus.Error: return qsTr("发生错误")
                case MainEvent.RunStatus.Init: return qsTr("初始化")
                default: return ""
                }
            }
        }
    }
}
