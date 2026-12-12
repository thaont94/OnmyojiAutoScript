import QtQuick
import QtQuick.Layouts
import QtQuick.Window
import QtQuick.Controls
import FluentUI

FluContentDialog{
    title:qsTr("全新GUI")
    message:qsTr("我们打算在2024.1.1全面切换新到GUI： OASX")
    negativeText:qsTr("了解")
    positiveText:qsTr("详情")
    onPositiveClicked:{
        Qt.openUrlExternally('https://github.com/nearaura/OASX')
    }
}
